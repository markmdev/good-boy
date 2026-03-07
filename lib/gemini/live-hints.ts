import { GoogleGenAI } from "@google/genai";

import type { DrillPackRecord } from "@/features/drill-packs/drill-pack-schema";
import {
  geminiLiveHintSchema,
  type GeminiLiveHint,
  type OvershootObservation,
  type SessionCoachEvent,
} from "@/features/sessions/session-coach-schema";
import type { CoachSessionState } from "@/features/sessions/session-coach-reducer";
import { env } from "@/lib/env";
import { parseModelJson } from "@/lib/json/parse-model-json";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const GEMINI_LIVE_HINT_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sendHint", "hintType", "hintText", "confidence", "cooldownSeconds"],
  properties: {
    sendHint: { type: "boolean" },
    hintType: { type: "string" },
    hintText: { type: "string", maxLength: 180 },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    cooldownSeconds: { type: "integer", minimum: 8, maximum: 30 },
  },
} as const;

type GenerateLiveHintInput = {
  dogName: string;
  drillPack: DrillPackRecord;
  event: SessionCoachEvent;
  observation: OvershootObservation;
  state: CoachSessionState;
  elapsedMs: number;
};

export type GeneratedLiveHintResult = {
  hint: GeminiLiveHint;
  promptPayload: Record<string, unknown>;
  rawText: string;
};

export async function generateGeminiLiveHint({
  dogName,
  drillPack,
  event,
  observation,
  state,
  elapsedMs,
}: GenerateLiveHintInput): Promise<GeneratedLiveHintResult> {
  const promptPayload = {
    dogName,
    drillId: drillPack._id,
    event,
    observation,
    elapsedSeconds: Math.round(elapsedMs / 1000),
    state: {
      repIndex: state.repIndex,
      failureStreak: state.failureStreak,
      cleanRepCount: state.cleanRepCount,
      secondsSinceLastHint:
        state.lastHintAtMs === null
          ? null
          : Math.round((elapsedMs - state.lastHintAtMs) / 1000),
    },
    rubric: drillPack.liveHintRubric,
    successCriteria: drillPack.successCriteria,
  };

  const response = await ai.models.generateContent({
    model: env.GEMINI_LIVE_HINT_MODEL,
    contents: JSON.stringify(promptPayload),
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: GEMINI_LIVE_HINT_RESPONSE_SCHEMA,
      temperature: 0.4,
      topP: 0.9,
      systemInstruction: [
        "You are a live dog-training coach helping a casual owner practice sit-stay.",
        "Return JSON only.",
        "Give one short text-only coaching hint or decide to stay silent.",
        "Keep the hint under 18 words, concrete, and encouraging.",
        "Do not mention confidence scores, AI, models, or uncertainty.",
      ].join(" "),
    },
  });

  const rawText = response.text;

  if (!rawText) {
    throw new Error("Gemini live hint response was empty.");
  }

  return {
    hint: geminiLiveHintSchema.parse(
      parseModelJson<GeminiLiveHint>(rawText, "Gemini live hint"),
    ),
    promptPayload,
    rawText,
  };
}
