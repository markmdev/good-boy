import { cookies } from "next/headers";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { getDrillPackRecordById } from "@/features/drill-packs/drill-pack-service";
import {
  OVERSHOOT_SIT_STAY_OUTPUT_JSON_SCHEMA,
  overshootObservationSchema,
  type SessionCoachEvent,
} from "@/features/sessions/session-coach-schema";
import {
  insertSessionCoachEvent,
  insertSessionCoachHint,
} from "@/features/sessions/session-coach-service";
import {
  INITIAL_COACH_SESSION_STATE,
  canRequestLiveHint,
  noteLiveHintSent,
  reduceOvershootObservation,
} from "@/features/sessions/session-coach-reducer";
import { getTrainingSessionForOwner } from "@/features/sessions/session-service";
import { generateGeminiLiveHint } from "@/lib/gemini/live-hints";
import { createId } from "@/lib/ids";
import { parseModelJson } from "@/lib/json/parse-model-json";
import { createSessionAnalysisToken } from "@/lib/livekit/room-token";
import { createOvershootClient, parseOvershootMessage } from "@/lib/overshoot/live-coach";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

type CoachRouteProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

function encodeSse(eventName: string, data: unknown) {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

function buildObservationSummary(dogState: string, handlerState: string) {
  return `Dog ${dogState.replace("_", " ")}, handler ${handlerState.replace("_", " ")}.`;
}

function shouldHandleDerivedEvent(event: SessionCoachEvent) {
  return (
    event.type === "rep_started_before_settle" ||
    event.type === "dog_creeping" ||
    event.type === "dog_broke_position" ||
    event.type === "clean_rep_completed"
  );
}

export async function GET(request: Request, { params }: CoachRouteProps) {
  const cookieStore = await cookies();
  const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

  if (!ownerId) {
    return new Response(
      encodeSse("coach-error", {
        message: "Owner context is missing. Reload the app and try again.",
      }),
      {
        status: 401,
        headers: {
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "Content-Type": "text/event-stream",
        },
      },
    );
  }

  const { sessionId } = await params;
  const session = await getTrainingSessionForOwner(sessionId, ownerId);

  if (!session) {
    return new Response(
      encodeSse("coach-error", {
        message: `Session not found: ${sessionId}`,
      }),
      {
        status: 404,
        headers: {
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "Content-Type": "text/event-stream",
        },
      },
    );
  }

  const drillPack = await getDrillPackRecordById(session.drillPackId);

  if (!drillPack) {
    return new Response(
      encodeSse("coach-error", {
        message: `Drill pack not found: ${session.drillPackId}`,
      }),
      {
        status: 404,
        headers: {
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "Content-Type": "text/event-stream",
        },
      },
    );
  }

  const encoder = new TextEncoder();
  const overshootClient = createOvershootClient();
  const sessionStartedAtMs = Date.parse(session.startedAt);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      let keepaliveInterval: ReturnType<typeof setInterval> | null = null;
      let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
      let overshootWs: WebSocket | null = null;
      let overshootStreamId: string | null = null;
      let coachState = INITIAL_COACH_SESSION_STATE;

      const safeEnqueue = (eventName: string, data: unknown) => {
        if (closed) {
          return;
        }

        try {
          controller.enqueue(encoder.encode(encodeSse(eventName, data)));
        } catch {
          closed = true;
        }
      };

      const trace = (
        source: "system" | "overshoot" | "gemini",
        direction: "input" | "output" | "event" | "error",
        title: string,
        detail: string,
      ) => {
        safeEnqueue("trace", {
          id: createId("trace"),
          source,
          direction,
          title,
          detail,
        });
      };

      const closeAll = async (statusMessage?: string) => {
        if (closed) {
          return;
        }

        closed = true;

        if (heartbeatInterval) {
          clearInterval(heartbeatInterval);
        }

        if (keepaliveInterval) {
          clearInterval(keepaliveInterval);
        }

        if (overshootWs && overshootWs.readyState === WebSocket.OPEN) {
          overshootWs.close();
        }

        if (overshootStreamId) {
          try {
            await overshootClient.closeStream(overshootStreamId);
          } catch {
            // Ignore cleanup failures during stream teardown.
          }
        }

        if (statusMessage) {
          safeEnqueue("status", {
            status: "ended",
            message: statusMessage,
          });
        }

        try {
          controller.close();
        } catch {
          // Ignore duplicate close attempts from racey disconnect paths.
        }
      };

      request.signal.addEventListener("abort", () => {
        void closeAll("Coach stream disconnected.");
      });

      safeEnqueue("status", {
        status: "connecting",
        message: "Starting Overshoot analysis stream.",
      });
      trace("system", "event", "Coach route", `Session ${session.id} for ${session.dogName}`);

      try {
        const analysisToken = await createSessionAnalysisToken(session.livekitRoom, session.id);
        const createdStream = await overshootClient.createStream({
          source: {
            type: "livekit",
            url: env.LIVEKIT_URL,
            token: analysisToken,
          },
          mode: "clip",
          processing: {
            clip_length_seconds: 1.0,
            delay_seconds: 0.75,
            target_fps: 6,
          },
          inference: {
            prompt: drillPack.overshootPrompt,
            backend: "overshoot",
            model: env.OVERSHOOT_LIVE_MODEL,
            output_schema_json: OVERSHOOT_SIT_STAY_OUTPUT_JSON_SCHEMA,
            max_output_tokens: 80,
          },
          client: {
            request_id: session.id,
          },
        });

        overshootStreamId = createdStream.stream_id;
        overshootWs = overshootClient.connectWebSocket(createdStream.stream_id);
        trace(
          "overshoot",
          "input",
          "Stream created",
          `stream=${createdStream.stream_id} model=${env.OVERSHOOT_LIVE_MODEL}`,
        );

        heartbeatInterval = setInterval(() => {
          if (!closed) {
            try {
              controller.enqueue(encoder.encode(": heartbeat\n\n"));
            } catch {
              closed = true;
            }
          }
        }, 10_000);

        const keepaliveMs = Math.max(
          10_000,
          Math.min((createdStream.lease?.ttl_seconds ?? 30) * 500, 20_000),
        );
        keepaliveInterval = setInterval(() => {
          if (!overshootStreamId || closed) {
            return;
          }

          void overshootClient.renewLease(overshootStreamId).catch(() => {
            safeEnqueue("coach-error", {
              message: "Overshoot keepalive failed.",
            });
          });
        }, keepaliveMs);

        overshootWs.addEventListener("open", () => {
          overshootWs?.send(
            JSON.stringify({
              api_key: env.OVERSHOOT_API_KEY,
            }),
          );
          trace("overshoot", "event", "WebSocket open", "Sent Overshoot auth payload.");
          safeEnqueue("status", {
            status: "live",
            message: "Coach stream is live.",
          });
        });

        overshootWs.addEventListener("message", (message) => {
          void (async () => {
            try {
              const inference = await parseOvershootMessage(message.data);

              if (!inference) {
                return;
              }

               trace(
                "overshoot",
                inference.ok ? "output" : "error",
                "Inference payload",
                [
                  `ok=${String(inference.ok)}`,
                  `finish=${String(inference.finish_reason)}`,
                  `latency=${inference.total_latency_ms}ms`,
                  `raw=${(inference.result ?? inference.error ?? "").slice(0, 260)}`,
                ].join(" | "),
              );

              if (!inference.ok) {
                safeEnqueue("coach-error", {
                  message: inference.error ?? "Overshoot inference failed.",
                });
                return;
              }

              const parsedObservation = overshootObservationSchema.parse(
                parseModelJson(inference.result, "Overshoot"),
              );
              trace(
                "overshoot",
                "output",
                "Observation parsed",
                JSON.stringify(parsedObservation).slice(0, 260),
              );
              const elapsedMs = Math.max(0, Date.now() - sessionStartedAtMs);
              const observationEvent = {
                id: createId("evt"),
                sessionId: session.id,
                source: "overshoot" as const,
                type: "clip_observation" as const,
                summary: buildObservationSummary(
                  parsedObservation.dogState,
                  parsedObservation.handlerState,
                ),
                startMs: elapsedMs,
                endMs: null,
                confidence: parsedObservation.confidence,
                severity: "neutral" as const,
                payload: parsedObservation,
                createdAt: new Date().toISOString(),
              };

              await insertSessionCoachEvent(observationEvent);
              safeEnqueue("observation", {
                id: observationEvent.id,
                summary: observationEvent.summary,
                startMs: observationEvent.startMs,
                confidence: observationEvent.confidence,
                payload: parsedObservation,
              });

              const reduced = reduceOvershootObservation({
                sessionId: session.id,
                elapsedMs,
                observation: parsedObservation,
                state: coachState,
              });

              coachState = reduced.nextState;

              for (const derivedEvent of reduced.derivedEvents) {
                await insertSessionCoachEvent(derivedEvent);
                safeEnqueue("coach-event", {
                  id: derivedEvent.id,
                  type: derivedEvent.type,
                  summary: derivedEvent.summary,
                  severity: derivedEvent.severity,
                  startMs: derivedEvent.startMs,
                  confidence: derivedEvent.confidence,
                  payload: derivedEvent.payload,
                });

                if (!shouldHandleDerivedEvent(derivedEvent)) {
                  continue;
                }

                if (!canRequestLiveHint(coachState, derivedEvent, elapsedMs)) {
                  continue;
                }

                trace(
                  "gemini",
                  "input",
                  "Hint request",
                  `${derivedEvent.type} @ ${Math.round(elapsedMs / 1000)}s`,
                );

                const liveHintResult = await generateGeminiLiveHint({
                  dogName: session.dogName,
                  drillPack,
                  event: derivedEvent,
                  observation: parsedObservation,
                  state: coachState,
                  elapsedMs,
                });
                trace(
                  "gemini",
                  "output",
                  "Hint response",
                  liveHintResult.rawText.slice(0, 260),
                );
                const hint = liveHintResult.hint;

                if (!hint.sendHint) {
                  continue;
                }

                coachState = noteLiveHintSent(
                  coachState,
                  elapsedMs,
                  hint.cooldownSeconds * 1000,
                );

                const hintId = createId("hint");
                const createdAt = new Date().toISOString();

                await insertSessionCoachHint({
                  id: hintId,
                  sessionId: session.id,
                  hintType: hint.hintType,
                  text: hint.hintText,
                  confidence: hint.confidence,
                  createdMs: elapsedMs,
                  triggerEventIds: [derivedEvent.id],
                  payload: {
                    eventType: derivedEvent.type,
                    eventSummary: derivedEvent.summary,
                    observation: parsedObservation,
                  },
                  createdAt,
                });

                safeEnqueue("hint", {
                  id: hintId,
                  hintType: hint.hintType,
                  text: hint.hintText,
                  confidence: hint.confidence,
                  createdMs: elapsedMs,
                  triggerEventIds: [derivedEvent.id],
                });
              }
            } catch (error) {
              trace(
                "overshoot",
                "error",
                "Processing error",
                error instanceof Error ? error.message : "Coach processing failed.",
              );
              safeEnqueue("coach-error", {
                message:
                  error instanceof Error
                    ? error.message
                    : "Coach processing failed.",
              });
            }
          })();
        });

        overshootWs.addEventListener("close", () => {
          void closeAll("Coach stream closed.");
        });

        overshootWs.addEventListener("error", () => {
          trace("overshoot", "error", "WebSocket error", "Overshoot websocket error.");
          safeEnqueue("coach-error", {
            message: "Overshoot websocket error.",
          });
        });
      } catch (error) {
        trace(
          "system",
          "error",
          "Coach route startup failed",
          error instanceof Error ? error.message : "Could not start coach stream.",
        );
        safeEnqueue("coach-error", {
          message:
            error instanceof Error
              ? error.message
              : "Could not start coach stream.",
        });
        await closeAll();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Accel-Buffering": "no",
    },
  });
}
