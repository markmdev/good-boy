"use client";

import Image from "next/image";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  CircleStop,
  Download,
  FileText,
  LoaderCircle,
  PawPrint,
  PersonStanding,
  Radio,
  RefreshCcw,
  ScanSearch,
  Sparkles,
  Upload,
  Video,
  Wifi,
} from "lucide-react";
import {
  createLocalVideoTrack,
  type LocalVideoTrack,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";

import type { SessionStatus } from "@/features/sessions/session-schema";
import type { SessionReview } from "@/features/sessions/session-review-schema";

type LiveSessionShellProps = {
  sessionId: string;
  dogName: string;
  drillTitle: string;
  initialSessionStatus: SessionStatus;
  roomName: string;
  livekitUrl: string;
  participantToken: string;
  maxDurationSeconds: number;
};

type ConnectionState = "connecting" | "live" | "ended" | "error";
type CoachConnectionState = "idle" | "connecting" | "live" | "ended" | "error";
type ReviewStatus = "idle" | "uploading" | "reviewing" | "ready" | "error";
type DebugFilter = "all" | DebugEntry["source"];

type RecordingState = {
  status: "idle" | "recording" | "finalizing" | "ready" | "unsupported" | "error";
  durationSeconds: number;
  errorMessage: string | null;
  recordingUrl: string | null;
  recordingBytes: number;
  mimeType: string | null;
};

type CoachObservation = {
  id: string;
  summary: string;
  startMs: number;
  confidence: number | null;
  payload: {
    dogState: string;
    handlerState: string;
    notes: string;
  };
};

type CoachEvent = {
  id: string;
  type: string;
  summary: string;
  severity: "neutral" | "warning" | "positive";
  startMs: number;
  confidence: number | null;
};

type CoachHint = {
  id: string;
  hintType: string;
  text: string;
  confidence: number | null;
  createdMs: number;
};

type DebugEntry = {
  id: string;
  source: "livekit" | "overshoot" | "gemini" | "nanobanana" | "review" | "system";
  direction: "input" | "output" | "event" | "error";
  title: string;
  detail: string;
  timestamp: string;
};

type ReviewState = {
  status: ReviewStatus;
  review: SessionReview | null;
  errorMessage: string | null;
};

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
  }

  return [minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

function formatElapsedMs(value: number) {
  return formatDuration(Math.max(0, Math.round(value / 1000)));
}

function formatBytes(value: number) {
  if (value < 1024 * 1024) {
    return `${Math.max(1, Math.round(value / 1024))} KB`;
  }

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatNowLabel() {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());
}

function normalizeMimeType(mimeType: string | null) {
  if (!mimeType) {
    return "video/webm";
  }

  return mimeType.split(";")[0]?.trim() || "video/webm";
}

function extensionForMimeType(mimeType: string | null) {
  return normalizeMimeType(mimeType).includes("mp4") ? ".mp4" : ".webm";
}

function pickRecorderMimeType() {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }

  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ];

  return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) ?? null;
}

function panelClassName(extraClassName = "") {
  return [
    "rounded-[28px] border border-white/60 bg-[rgba(255,252,245,0.96)] shadow-[0_18px_50px_-22px_rgba(98,77,50,0.22)] backdrop-blur",
    extraClassName,
  ]
    .filter(Boolean)
    .join(" ");
}

function statusToneClasses(tone: "neutral" | "positive" | "warning") {
  if (tone === "positive") {
    return "border-[#d8eadb] bg-[#eff8f1] text-[#2d6f3d]";
  }

  if (tone === "warning") {
    return "border-[#f4dfb8] bg-[#fff4dc] text-[#8a6323]";
  }

  return "border-[#eadfcb] bg-[#f6f1e5] text-[#6b5b46]";
}

function sourceBadgeClasses(source: DebugEntry["source"]) {
  if (source === "livekit") {
    return "bg-[#eaf4ff] text-[#265f9d]";
  }

  if (source === "overshoot") {
    return "bg-[#fff2d9] text-[#8a6112]";
  }

  if (source === "gemini") {
    return "bg-[#edf8eb] text-[#2c7142]";
  }

  if (source === "nanobanana") {
    return "bg-[#ffeede] text-[#96501a]";
  }

  if (source === "review") {
    return "bg-[#f3ebff] text-[#6c47a3]";
  }

  return "bg-[#f2eee6] text-[#695843]";
}

function directionLabel(direction: DebugEntry["direction"]) {
  if (direction === "input") {
    return "IN";
  }

  if (direction === "output") {
    return "OUT";
  }

  if (direction === "error") {
    return "ERR";
  }

  return "EVT";
}

function humanizeToken(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function toneSurfaceClasses(tone: "neutral" | "positive" | "warning") {
  if (tone === "positive") {
    return "border-[#d8eadb] bg-[#eef7ef] text-[#2d6f3d]";
  }

  if (tone === "warning") {
    return "border-[#f4dfb8] bg-[#fff4dc] text-[#8a6323]";
  }

  return "border-[#eadfcb] bg-[#fbf6eb] text-[#6b5b46]";
}

function dogStateTone(state: CoachObservation["payload"]["dogState"]) {
  if (state === "settled") {
    return "positive" as const;
  }

  if (state === "creeping" || state === "broke") {
    return "warning" as const;
  }

  return "neutral" as const;
}

function handlerStateTone(state: CoachObservation["payload"]["handlerState"]) {
  if (state === "holding" || state === "rewarding") {
    return "positive" as const;
  }

  if (state === "stepping_away" || state === "returning") {
    return "warning" as const;
  }

  return "neutral" as const;
}

function visibilitySnapshot(observation: CoachObservation | null) {
  if (!observation) {
    return {
      title: "Waiting for framing",
      detail: "Overshoot has not returned its first scene read yet.",
      tone: "neutral" as const,
    };
  }

  if (observation.payload.dogState === "unknown" && observation.payload.handlerState === "unknown") {
    return {
      title: "Scene unclear",
      detail: observation.payload.notes || "The camera cannot confidently read the dog or handler.",
      tone: "warning" as const,
    };
  }

  if (observation.payload.notes) {
    return {
      title: "Both in frame",
      detail: observation.payload.notes,
      tone: "positive" as const,
    };
  }

  return {
    title: "Both in frame",
    detail: "Overshoot can see the dog and handler clearly enough to structure the scene.",
    tone: "positive" as const,
  };
}

function confidencePercent(confidence: number | null) {
  if (confidence === null) {
    return "No reading";
  }

  return `${Math.round(confidence * 100)}%`;
}

function ConfidenceMeter({ confidence }: { confidence: number | null }) {
  const width = confidence === null ? 6 : Math.max(8, Math.round(confidence * 100));

  return (
    <div className="rounded-[20px] border border-[#eadfcb] bg-[#fbf6eb] px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
            Confidence
          </p>
          <p className="mt-2 text-lg font-extrabold text-foreground">
            {confidencePercent(confidence)}
          </p>
        </div>
        <BarChart3 className="size-5 text-[#6b5b46]" strokeWidth={2.3} />
      </div>
      <div className="mt-4 h-2 rounded-full bg-white">
        <div
          className="h-full rounded-full bg-[#fdc55e] transition-[width] duration-300"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function StateSnapshotCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  tone: "neutral" | "positive" | "warning";
}) {
  return (
    <div className={["rounded-[22px] border px-4 py-4", toneSurfaceClasses(tone)].join(" ")}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] opacity-75">
            {label}
          </p>
          <p className="mt-2 text-lg font-extrabold text-foreground">{value}</p>
        </div>
        <div className="text-current">{icon}</div>
      </div>
      <p className="mt-3 text-sm leading-6">{detail}</p>
    </div>
  );
}

function StatusPill({
  icon,
  label,
  tone,
}: {
  icon: ReactNode;
  label: string;
  tone: "neutral" | "positive" | "warning";
}) {
  return (
    <div
      className={[
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.08em]",
        statusToneClasses(tone),
      ].join(" ")}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}

function LogFilterPill({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] transition-colors",
        active
          ? "bg-[#1a1a1a] text-white"
          : "bg-[#f2eee6] text-[#695843] hover:bg-[#eae1d0]",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function EmptyBlock({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-[24px] border border-dashed border-[#eadfcb] bg-[#fbf7ee] px-5 py-6">
      <p className="text-sm font-extrabold text-foreground">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[#6b5b46]">{body}</p>
    </div>
  );
}

function DebugRow({ entry }: { entry: DebugEntry }) {
  return (
    <div className="rounded-[22px] border border-[#ece3d4] bg-white px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={[
              "rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em]",
              sourceBadgeClasses(entry.source),
            ].join(" ")}
          >
            {entry.source}
          </span>
          <span className="rounded-full bg-[#151515] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
            {directionLabel(entry.direction)}
          </span>
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
          {entry.timestamp}
        </span>
      </div>
      <p className="mt-3 text-sm font-extrabold text-foreground">{entry.title}</p>
      <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-xs leading-5 text-[#645641]">
        {entry.detail}
      </pre>
    </div>
  );
}

export function LiveSessionShell({
  sessionId,
  dogName,
  drillTitle,
  initialSessionStatus,
  roomName,
  livekitUrl,
  participantToken,
  maxDurationSeconds,
}: LiveSessionShellProps) {
  const initialSessionEnded =
    initialSessionStatus === "complete" ||
    initialSessionStatus === "uploading" ||
    initialSessionStatus === "reviewing" ||
    initialSessionStatus === "failed";
  const livePreviewVideoRef = useRef<HTMLVideoElement | null>(null);
  const playbackVideoRef = useRef<HTMLVideoElement | null>(null);
  const roomRef = useRef<Room | null>(null);
  const localVideoTrackRef = useRef<LocalVideoTrack | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const coachEventSourceRef = useRef<EventSource | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingBlobRef = useRef<Blob | null>(null);
  const recordingUrlRef = useRef<string | null>(null);
  const recordingFinalizedRef = useRef(false);
  const stopSessionRef = useRef<((reason: "manual" | "auto") => Promise<void>) | null>(null);
  const stopRequestedRef = useRef(false);
  const coachStreamClosedRef = useRef(false);
  const reviewInFlightRef = useRef(false);
  const autoReviewRequestedRef = useRef(false);

  const [connectionState, setConnectionState] = useState<ConnectionState>(
    initialSessionEnded ? "ended" : "connecting",
  );
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [recordingState, setRecordingState] = useState<RecordingState>({
    status: "idle",
    durationSeconds: 0,
    errorMessage: null,
    recordingUrl: null,
    recordingBytes: 0,
    mimeType: null,
  });
  const [coachConnectionState, setCoachConnectionState] = useState<CoachConnectionState>(
    initialSessionEnded ? "ended" : "idle",
  );
  const [coachStatusMessage, setCoachStatusMessage] = useState(
    initialSessionEnded
      ? "Loading the saved replay and review for this completed session."
      : "Waiting for the live room before starting analysis.",
  );
  const [coachError, setCoachError] = useState<string | null>(null);
  const [latestObservation, setLatestObservation] = useState<CoachObservation | null>(null);
  const [coachEvents, setCoachEvents] = useState<CoachEvent[]>([]);
  const [coachHints, setCoachHints] = useState<CoachHint[]>([]);
  const [debugEntries, setDebugEntries] = useState<DebugEntry[]>([]);
  const [debugFilter, setDebugFilter] = useState<DebugFilter>("all");
  const [reviewState, setReviewState] = useState<ReviewState>({
    status: "idle",
    review: null,
    errorMessage: null,
  });
  const [sessionEnding, setSessionEnding] = useState(false);
  const [debugExpanded, setDebugExpanded] = useState(false);

  const latestHint = coachHints[0] ?? null;

  const visibleDebugEntries = useMemo(() => {
    if (debugFilter === "all") {
      return debugEntries;
    }

    return debugEntries.filter((entry) => entry.source === debugFilter);
  }, [debugEntries, debugFilter]);

  const appendDebugEntry = useCallback(
    (
      source: DebugEntry["source"],
      direction: DebugEntry["direction"],
      title: string,
      detail: string,
    ) => {
      setDebugEntries((current) => [
        {
          id: crypto.randomUUID(),
          source,
          direction,
          title,
          detail,
          timestamp: formatNowLabel(),
        },
        ...current,
      ].slice(0, 60));
    },
    [],
  );

  const fetchSavedReview = useCallback(async () => {
    const response = await fetch(`/api/sessions/${sessionId}/review`, {
      cache: "no-store",
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(payload?.error ?? "Could not load the saved review.");
    }

    const payload = (await response.json()) as {
      review: SessionReview | null;
    };

    return payload.review;
  }, [sessionId]);

  const fetchSavedRecording = useCallback(async () => {
    const response = await fetch(`/api/sessions/${sessionId}/recording`, {
      method: "HEAD",
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const sizeHeader = response.headers.get("content-length");
    const mimeType = normalizeMimeType(response.headers.get("content-type"));
    const size = sizeHeader ? Number.parseInt(sizeHeader, 10) : 0;

    return {
      url: `/api/sessions/${sessionId}/recording`,
      size: Number.isFinite(size) ? size : 0,
      mimeType,
    };
  }, [sessionId]);

  const runReview = useCallback(
    async (recordingBlob: Blob, force = false) => {
      if (reviewInFlightRef.current) {
        return;
      }

      if (!force && autoReviewRequestedRef.current) {
        return;
      }

      autoReviewRequestedRef.current = true;
      reviewInFlightRef.current = true;

      const normalizedMimeType = normalizeMimeType(recordingBlob.type);

      setReviewState((current) => ({
        status: "uploading",
        review: force ? current.review : null,
        errorMessage: null,
      }));
      setCoachStatusMessage("Session ended. Uploading the replay clip for review.");
      appendDebugEntry(
        "review",
        "input",
        "Upload clip",
        `${normalizedMimeType} • ${formatBytes(recordingBlob.size)}`,
      );

      try {
        const file = new File(
          [recordingBlob],
          `${sessionId}-${drillTitle.toLowerCase().replace(/\s+/g, "-")}${extensionForMimeType(normalizedMimeType)}`,
          {
            type: normalizedMimeType,
          },
        );
        const formData = new FormData();
        formData.append("recording", file);

        setReviewState((current) => ({
          ...current,
          status: "reviewing",
          errorMessage: null,
        }));
        setCoachStatusMessage("Session ended. Gemini review and Nano Banana cards are running.");
        appendDebugEntry(
          "review",
          "event",
          "Run Gemini review",
          "Sending the recorded session to Gemini 3.1 Flash Lite and Nano Banana 2.",
        );

        const response = await fetch(`/api/sessions/${sessionId}/review`, {
          method: "POST",
          body: formData,
        });

        const payload = (await response.json().catch(() => null)) as
          | {
              review?: SessionReview | null;
              debugEntries?: Array<{
                source: DebugEntry["source"];
                direction: DebugEntry["direction"];
                title: string;
                detail: string;
              }>;
              error?: string;
            }
          | null;

        if (Array.isArray(payload?.debugEntries)) {
          payload.debugEntries.forEach((entry) => {
            appendDebugEntry(entry.source, entry.direction, entry.title, entry.detail);
          });
        }

        if (!response.ok || !payload?.review) {
          throw new Error(payload?.error ?? "Review generation failed.");
        }

        setReviewState({
          status: "ready",
          review: payload.review,
          errorMessage: null,
        });
        setCoachStatusMessage("Session ended. Review and cards are ready below.");
        appendDebugEntry(
          "review",
          "output",
          "Review ready",
          `Findings ${payload.review.findings.length} • Cards ${payload.review.cards.length}`,
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Review generation failed.";
        setReviewState((current) => ({
          status: "error",
          review: current.review,
          errorMessage: message,
        }));
        setCoachStatusMessage("Session ended. Review failed; check the debug console.");
        appendDebugEntry("review", "error", "Review failed", message);
      } finally {
        reviewInFlightRef.current = false;
      }
    },
    [appendDebugEntry, drillTitle, sessionId],
  );

  useEffect(() => {
    stopRequestedRef.current = false;
    coachStreamClosedRef.current = false;
    autoReviewRequestedRef.current = false;
    let cancelled = false;
    let durationInterval: number | null = null;
    let durationTimeout: number | null = null;

    function closeCoachStream() {
      coachStreamClosedRef.current = true;
      coachEventSourceRef.current?.close();
      coachEventSourceRef.current = null;
    }

    function parseEventPayload<T>(event: Event) {
      const messageEvent = event as MessageEvent<string>;
      return JSON.parse(messageEvent.data) as T;
    }

    function finalizeRecordingBlob(mimeType: string, reason: "stop" | "timeout") {
      if (recordingFinalizedRef.current) {
        return;
      }

      recordingFinalizedRef.current = true;
      const normalizedMimeType = normalizeMimeType(mimeType);
      const blob = new Blob(recordingChunksRef.current, {
        type: normalizedMimeType,
      });

      if (blob.size === 0) {
        setRecordingState((current) => ({
          ...current,
          status: "error",
          recordingUrl: null,
          recordingBytes: 0,
          mimeType: normalizedMimeType,
          errorMessage: "The local replay clip was empty, so analysis could not start.",
        }));
        appendDebugEntry(
          "system",
          "error",
          "Replay clip failed",
          "MediaRecorder finished without producing any video bytes.",
        );
        return;
      }

      const nextUrl = URL.createObjectURL(blob);

      recordingBlobRef.current = blob;

      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current);
      }

      recordingUrlRef.current = nextUrl;

      if (!cancelled) {
        setRecordingState((current) => ({
          ...current,
          status: "ready",
          recordingUrl: nextUrl,
          recordingBytes: blob.size,
          mimeType: normalizedMimeType,
          errorMessage: null,
        }));
        appendDebugEntry(
          "system",
          "output",
          "Replay clip ready",
          `${normalizedMimeType} • ${formatBytes(blob.size)} • finalized via ${reason}`,
        );
      }
    }

    async function stopLocalRecorder() {
      const recorder = recorderRef.current;

      if (!recorder || recorder.state === "inactive") {
        return;
      }

      setRecordingState((current) => ({
        ...current,
        status: "finalizing",
        errorMessage: null,
      }));
      appendDebugEntry(
        "system",
        "event",
        "Finalizing clip",
        "Stopping MediaRecorder and waiting for the replay clip.",
      );

      const mimeType = normalizeMimeType(recorder.mimeType || "video/webm");

      await new Promise<void>((resolve) => {
        let resolved = false;

        const finish = () => {
          if (resolved) {
            return;
          }

          resolved = true;
          window.clearTimeout(timeoutId);
          resolve();
        };

        const handleStop = () => {
          finalizeRecordingBlob(mimeType, "stop");
          finish();
        };

        const handleError = () => {
          appendDebugEntry(
            "system",
            "error",
            "Recorder error",
            "MediaRecorder emitted an error while stopping the local clip.",
          );
          finalizeRecordingBlob(mimeType, "timeout");
          finish();
        };

        const timeoutId = window.setTimeout(() => {
          appendDebugEntry(
            "system",
            "error",
            "Recorder stop timeout",
            "MediaRecorder did not emit stop quickly, so the clip was finalized from buffered chunks.",
          );
          finalizeRecordingBlob(mimeType, "timeout");
          finish();
        }, 4000);

        recorder.addEventListener("stop", handleStop, { once: true });
        recorder.addEventListener("error", handleError, { once: true });

        try {
          recorder.requestData();
        } catch {
          // Ignore requestData failures while the recorder is winding down.
        }

        try {
          recorder.stop();
        } catch {
          finalizeRecordingBlob(mimeType, "timeout");
          finish();
        }

        try {
          recorder.stream.getTracks().forEach((track) => {
            track.stop();
          });
        } catch {
          // Ignore recorder stream cleanup failures.
        }
      });
    }

    function releaseVideoTrack() {
      const localVideoTrack = localVideoTrackRef.current;

      if (!localVideoTrack) {
        return;
      }

      localVideoTrack.detach();
      localVideoTrack.stop();
      localVideoTrackRef.current = null;
    }

    function startCoachStream() {
      closeCoachStream();
      coachStreamClosedRef.current = false;
      setCoachConnectionState("connecting");
      setCoachStatusMessage("Connecting the coach stream.");
      setCoachError(null);
      appendDebugEntry("system", "event", "Coach stream", "Opening SSE connection.");

      const eventSource = new EventSource(`/api/sessions/${sessionId}/coach`);
      coachEventSourceRef.current = eventSource;

      eventSource.addEventListener("status", (event) => {
        try {
          const data = parseEventPayload<{
            status: CoachConnectionState;
            message: string;
          }>(event);
          setCoachConnectionState(data.status);
          setCoachStatusMessage(data.message);
          appendDebugEntry("system", "event", "Coach status", data.message);
        } catch (error) {
          appendDebugEntry(
            "system",
            "error",
            "Coach status parse failed",
            error instanceof Error ? error.message : "Invalid status payload.",
          );
        }
      });

      eventSource.addEventListener("observation", (event) => {
        try {
          const data = parseEventPayload<CoachObservation>(event);
          setLatestObservation(data);
        } catch (error) {
          appendDebugEntry(
            "overshoot",
            "error",
            "Observation parse failed",
            error instanceof Error ? error.message : "Invalid observation payload.",
          );
        }
      });

      eventSource.addEventListener("coach-event", (event) => {
        try {
          const data = parseEventPayload<CoachEvent>(event);
          setCoachEvents((current) => [data, ...current].slice(0, 8));
          appendDebugEntry(
            "overshoot",
            data.severity === "warning" ? "event" : "output",
            data.type,
            `${data.summary} @ ${formatElapsedMs(data.startMs)}`,
          );
        } catch (error) {
          appendDebugEntry(
            "overshoot",
            "error",
            "Coach event parse failed",
            error instanceof Error ? error.message : "Invalid coach event payload.",
          );
        }
      });

      eventSource.addEventListener("hint", (event) => {
        try {
          const data = parseEventPayload<CoachHint>(event);
          setCoachHints((current) => [data, ...current].slice(0, 6));
          appendDebugEntry(
            "gemini",
            "output",
            data.hintType,
            `${data.text} @ ${formatElapsedMs(data.createdMs)}`,
          );
        } catch (error) {
          appendDebugEntry(
            "gemini",
            "error",
            "Hint parse failed",
            error instanceof Error ? error.message : "Invalid hint payload.",
          );
        }
      });

      eventSource.addEventListener("trace", (event) => {
        try {
          const data = parseEventPayload<{
            source: DebugEntry["source"];
            direction: DebugEntry["direction"];
            title: string;
            detail: string;
          }>(event);
          appendDebugEntry(data.source, data.direction, data.title, data.detail);
        } catch (error) {
          appendDebugEntry(
            "system",
            "error",
            "Trace parse failed",
            error instanceof Error ? error.message : "Invalid trace payload.",
          );
        }
      });

      eventSource.addEventListener("coach-error", (event) => {
        try {
          const data = parseEventPayload<{ message: string }>(event);
          setCoachError(data.message);
          setCoachConnectionState("error");
          appendDebugEntry("system", "error", "Coach error", data.message);
        } catch (error) {
          appendDebugEntry(
            "system",
            "error",
            "Coach error parse failed",
            error instanceof Error ? error.message : "Invalid coach error payload.",
          );
        }
      });

      eventSource.onerror = () => {
        if (coachStreamClosedRef.current || cancelled || stopRequestedRef.current) {
          return;
        }

        setCoachConnectionState("error");
        setCoachError("The live coach stream disconnected.");
        setCoachStatusMessage("Overshoot disconnected before the session ended.");
        appendDebugEntry("system", "error", "Coach stream", "SSE connection dropped.");
        eventSource.close();
        coachEventSourceRef.current = null;
      };
    }

    async function stopSession(reason: "manual" | "auto") {
      if (stopRequestedRef.current) {
        return;
      }

      stopRequestedRef.current = true;
      setSessionEnding(true);

      if (durationTimeout) {
        window.clearTimeout(durationTimeout);
      }

      if (durationInterval) {
        window.clearInterval(durationInterval);
      }

      closeCoachStream();
      appendDebugEntry("system", "event", "Stop session", `Stopped by ${reason}.`);
      await stopLocalRecorder();

      const room = roomRef.current;

      if (room) {
        room.disconnect();
        roomRef.current = null;
      }

      releaseVideoTrack();

      try {
        await fetch(`/api/sessions/${sessionId}`, {
          method: "PATCH",
        });
        appendDebugEntry(
          "review",
          "event",
          "Session saved",
          "Session marked complete and ready for review.",
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not mark session complete.";
        setCoachError(message);
        appendDebugEntry("review", "error", "Session persist failed", message);
      }

      if (!cancelled) {
        setConnectionState("ended");
        setCoachConnectionState("ended");
        setCoachStatusMessage(
          reason === "auto"
            ? "Session cap reached. Replay and review are next."
            : "Session ended. Finalizing the local clip before analysis starts.",
        );
        setConnectionError(
          reason === "auto"
            ? "The session hit the time cap and stopped automatically."
            : null,
        );
        setSessionEnding(false);
      }
    }

    stopSessionRef.current = stopSession;

    if (initialSessionEnded) {
      appendDebugEntry(
        "system",
        "event",
        "Completed session reopened",
        "Skipping LiveKit startup and loading saved replay/review state.",
      );

      return () => {
        cancelled = true;

        if (recordingUrlRef.current?.startsWith("blob:")) {
          URL.revokeObjectURL(recordingUrlRef.current);
        }

        recordingUrlRef.current = null;
      };
    }

    async function startSession() {
      try {
        appendDebugEntry("livekit", "input", "Connect room", roomName);
        const room = new Room({
          adaptiveStream: false,
          dynacast: false,
        });
        roomRef.current = room;

        room.on(RoomEvent.Connected, () => {
          appendDebugEntry("livekit", "event", "Connected", "Joined the LiveKit room.");
        });
        room.on(RoomEvent.Disconnected, () => {
          appendDebugEntry("livekit", "event", "Disconnected", "Left the LiveKit room.");
        });

        await room.connect(livekitUrl, participantToken);

        const localVideoTrack = await createLocalVideoTrack({
          facingMode: "environment",
          frameRate: 24,
          resolution: {
            width: 1280,
            height: 720,
          },
        });
        localVideoTrackRef.current = localVideoTrack;
        appendDebugEntry(
          "livekit",
          "input",
          "Camera ready",
          "Rear camera initialized for publishing and local recording.",
        );

        await room.localParticipant.publishTrack(localVideoTrack, {
          source: Track.Source.Camera,
          simulcast: false,
        });
        appendDebugEntry(
          "livekit",
          "output",
          "Camera published",
          "The phone video track is now live in the room.",
        );

        if (livePreviewVideoRef.current) {
          localVideoTrack.attach(livePreviewVideoRef.current);
        }

        const recorderMimeType = pickRecorderMimeType();

        if (!recorderMimeType) {
          setRecordingState({
            status: "unsupported",
            durationSeconds: 0,
            errorMessage:
              "This browser can stream video, but it cannot create a local replay clip.",
            recordingUrl: null,
            recordingBytes: 0,
            mimeType: null,
          });
          setConnectionState("live");
          startCoachStream();
          appendDebugEntry(
            "system",
            "error",
            "Recorder unavailable",
            "MediaRecorder is not supported in this browser.",
          );
          return;
        }

        const recorderStream = new MediaStream([localVideoTrack.mediaStreamTrack]);
        const recorder = new MediaRecorder(recorderStream, {
          mimeType: recorderMimeType,
        });
        recorderRef.current = recorder;
        recordingChunksRef.current = [];
        recordingBlobRef.current = null;
        recordingFinalizedRef.current = false;

        recorder.addEventListener("dataavailable", (event) => {
          if (event.data.size > 0) {
            recordingChunksRef.current.push(event.data);
          }
        });

        recorder.addEventListener("stop", () => {
          finalizeRecordingBlob(recorderMimeType, "stop");
        });

        recorder.start(1000);
        appendDebugEntry(
          "system",
          "event",
          "Recorder started",
          normalizeMimeType(recorderMimeType),
        );

        if (!cancelled) {
          setConnectionState("live");
          setRecordingState({
            status: "recording",
            durationSeconds: 0,
            errorMessage: null,
            recordingUrl: null,
            recordingBytes: 0,
            mimeType: normalizeMimeType(recorderMimeType),
          });
          startCoachStream();
        }

        durationInterval = window.setInterval(() => {
          if (!cancelled) {
            setRecordingState((current) => ({
              ...current,
              durationSeconds: current.durationSeconds + 1,
            }));
          }
        }, 1000);

        durationTimeout = window.setTimeout(() => {
          void stopSession("auto");
        }, maxDurationSeconds * 1000);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "The live session could not start.";
        setConnectionState("error");
        setConnectionError(message);
        setRecordingState((current) => ({
          ...current,
          status: "error",
          errorMessage: message,
        }));
        appendDebugEntry("livekit", "error", "Start failed", message);
      }
    }

    void startSession();

    return () => {
      cancelled = true;
      stopRequestedRef.current = true;

      if (durationTimeout) {
        window.clearTimeout(durationTimeout);
      }

      if (durationInterval) {
        window.clearInterval(durationInterval);
      }

      closeCoachStream();

      const recorder = recorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }

      const room = roomRef.current;

      if (room) {
        room.disconnect();
        roomRef.current = null;
      }

      releaseVideoTrack();

      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current);
        recordingUrlRef.current = null;
      }
    };
  }, [
    appendDebugEntry,
    initialSessionEnded,
    livekitUrl,
    maxDurationSeconds,
    participantToken,
    roomName,
    sessionId,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecording() {
      if (connectionState !== "ended") {
        return;
      }

      if (recordingBlobRef.current || recordingState.recordingUrl) {
        return;
      }

      try {
        const existingRecording = await fetchSavedRecording();

        if (!existingRecording || cancelled) {
          return;
        }

        recordingUrlRef.current = existingRecording.url;
        setRecordingState((current) => ({
          ...current,
          status: "ready",
          recordingUrl: existingRecording.url,
          recordingBytes: existingRecording.size,
          mimeType: existingRecording.mimeType,
          errorMessage: null,
        }));
        appendDebugEntry(
          "review",
          "output",
          "Loaded saved replay",
          `${existingRecording.mimeType} • ${formatBytes(existingRecording.size)}`,
        );
      } catch (error) {
        appendDebugEntry(
          "review",
          "error",
          "Replay lookup failed",
          error instanceof Error ? error.message : "Could not load existing replay.",
        );
      }
    }

    void loadRecording();

    return () => {
      cancelled = true;
    };
  }, [appendDebugEntry, connectionState, fetchSavedRecording, recordingState.recordingUrl]);

  useEffect(() => {
    let cancelled = false;

    async function loadReview() {
      if (connectionState !== "ended") {
        return;
      }

      if (reviewState.status === "ready" || reviewState.status === "uploading" || reviewState.status === "reviewing") {
        return;
      }

      try {
        const existingReview = await fetchSavedReview();

        if (cancelled) {
          return;
        }

        if (existingReview?.status === "ready") {
          setReviewState({
            status: "ready",
            review: existingReview,
            errorMessage: null,
          });
          appendDebugEntry(
            "review",
            "output",
            "Loaded saved review",
            `Findings ${existingReview.findings.length} • Cards ${existingReview.cards.length}`,
          );
          return;
        }

        if (existingReview?.status === "failed") {
          setReviewState({
            status: "error",
            review: null,
            errorMessage: existingReview.errorMessage ?? "Saved review failed.",
          });
        }
      } catch (error) {
        appendDebugEntry(
          "review",
          "error",
          "Review lookup failed",
          error instanceof Error ? error.message : "Could not load existing review.",
        );
      }

      if (recordingBlobRef.current && !cancelled) {
        await runReview(recordingBlobRef.current);
      }
    }

    void loadReview();

    return () => {
      cancelled = true;
    };
  }, [
    appendDebugEntry,
    connectionState,
    fetchSavedReview,
    recordingState.status,
    reviewState.status,
    runReview,
  ]);

  useEffect(() => {
    if (
      coachError ||
      connectionError ||
      recordingState.errorMessage ||
      reviewState.status === "error"
    ) {
      setDebugExpanded(true);
    }
  }, [coachError, connectionError, recordingState.errorMessage, reviewState.status]);

  const canStopSession = connectionState === "live" && !sessionEnding;
  const canDownloadClip = Boolean(recordingState.recordingUrl);
  const canRunReview =
    connectionState === "ended" &&
    Boolean(recordingBlobRef.current) &&
    reviewState.status !== "uploading" &&
    reviewState.status !== "reviewing";
  const activeReview = reviewState.review;
  const analysisButtonLabel =
    recordingState.status === "finalizing"
      ? "Finalizing clip"
      : reviewState.status === "uploading"
        ? "Uploading clip"
        : reviewState.status === "reviewing"
          ? "Running models"
          : activeReview
            ? "Regenerate analysis"
            : "Run analysis";
  const analysisButtonBusy =
    recordingState.status === "finalizing" ||
    reviewState.status === "uploading" ||
    reviewState.status === "reviewing";
  const visibilityState = visibilitySnapshot(latestObservation);
  const quickJumpFindings = activeReview?.findings.slice(0, 3) ?? [];
  const spotlightCard = activeReview?.cards[0] ?? null;
  const supportingCards = activeReview?.cards.slice(1) ?? [];
  const recentMoments = coachEvents.slice(0, 3);
  const liveStateSummary =
    latestObservation?.payload.notes ||
    "Overshoot is structuring the current frame so the session has a readable live state.";
  const analysisDisabledReason =
    connectionState !== "ended"
      ? "Analysis unlocks after you end the session."
      : recordingState.status === "finalizing"
        ? "Finishing the local replay clip first."
        : recordingState.errorMessage
          ? "The local replay clip failed, so review cannot start."
          : !recordingBlobRef.current
            ? "No local replay clip is available yet."
            : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_390px]">
        <section className={panelClassName("p-5 sm:p-6")}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8d7a60]">
                Practice
              </p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-foreground md:text-[2.5rem]">
                {dogName} · {drillTitle}
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-[#6b5b46]">
                Stay focused on the camera surface while you practice. Once you end the session, this same panel becomes the replay player for Gemini&apos;s review.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusPill
                icon={
                  connectionState === "connecting" ? (
                    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2.4} />
                  ) : connectionState === "live" ? (
                    <Wifi className="size-3.5" strokeWidth={2.4} />
                  ) : connectionState === "ended" ? (
                    <CheckCircle2 className="size-3.5" strokeWidth={2.4} />
                  ) : (
                    <AlertCircle className="size-3.5" strokeWidth={2.4} />
                  )
                }
                label={
                  connectionState === "connecting"
                    ? "Room connecting"
                    : connectionState === "live"
                      ? "Room live"
                      : connectionState === "ended"
                        ? "Session ended"
                        : "Room issue"
                }
                tone={
                  connectionState === "live" || connectionState === "ended"
                    ? "positive"
                    : connectionState === "error"
                      ? "warning"
                      : "neutral"
                }
              />
              <StatusPill
                icon={<Video className="size-3.5" strokeWidth={2.4} />}
                label={`${formatDuration(recordingState.durationSeconds)} / ${formatDuration(maxDurationSeconds)}`}
                tone="neutral"
              />
              <StatusPill
                icon={
                  coachConnectionState === "connecting" ? (
                    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2.4} />
                  ) : coachConnectionState === "live" ? (
                    <Radio className="size-3.5" strokeWidth={2.4} />
                  ) : coachConnectionState === "ended" ? (
                    <CheckCircle2 className="size-3.5" strokeWidth={2.4} />
                  ) : (
                    <AlertCircle className="size-3.5" strokeWidth={2.4} />
                  )
                }
                label={
                  coachConnectionState === "idle"
                    ? "Coach idle"
                    : coachConnectionState === "connecting"
                      ? "Overshoot connecting"
                      : coachConnectionState === "live"
                        ? "Overshoot live"
                        : coachConnectionState === "ended"
                          ? "Coach ended"
                          : "Coach issue"
                }
                tone={
                  coachConnectionState === "live" || coachConnectionState === "ended"
                    ? "positive"
                    : coachConnectionState === "error"
                      ? "warning"
                      : "neutral"
                }
              />
            </div>
          </div>

          <div className="mt-5 rounded-[28px] bg-[#111111] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
            <div className="aspect-video overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_top,rgba(253,197,94,0.14),transparent_40%),#1d1d1d]">
              {connectionState === "ended" && recordingState.recordingUrl ? (
                <video
                  ref={playbackVideoRef}
                  className="size-full bg-black object-contain"
                  controls
                  playsInline
                  src={recordingState.recordingUrl}
                />
              ) : (
                <video
                  ref={livePreviewVideoRef}
                  autoPlay
                  className="size-full object-cover"
                  muted
                  playsInline
                />
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {canStopSession ? (
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#161616] px-5 py-3 text-sm font-extrabold text-white shadow-[0_18px_40px_-22px_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5"
                onClick={() => {
                  void stopSessionRef.current?.("manual");
                }}
                type="button"
              >
                <CircleStop className="size-4" strokeWidth={2.4} />
                End session
              </button>
            ) : null}

            <button
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd2bc] bg-[#fff7e7] px-5 py-3 text-sm font-extrabold text-[#53442c] transition-colors hover:bg-[#fff0ca] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={!canRunReview}
              onClick={() => {
                if (recordingBlobRef.current) {
                  void runReview(recordingBlobRef.current, true);
                }
              }}
              type="button"
            >
              {analysisButtonBusy ? (
                <LoaderCircle className="size-4 animate-spin" strokeWidth={2.4} />
              ) : (
                <RefreshCcw className="size-4" strokeWidth={2.4} />
              )}
              {analysisButtonLabel}
            </button>

            {canDownloadClip && recordingState.recordingUrl ? (
              <a
                className="inline-flex items-center gap-2 rounded-full border border-[#e7dfd2] bg-white px-5 py-3 text-sm font-extrabold text-foreground transition-colors hover:bg-[#faf6ef]"
                download={`${sessionId}-${drillTitle.toLowerCase().replace(/\s+/g, "-")}${extensionForMimeType(recordingState.mimeType)}`}
                href={recordingState.recordingUrl}
              >
                <Download className="size-4" strokeWidth={2.4} />
                Download clip
              </a>
            ) : null}
          </div>

          {analysisDisabledReason ? (
            <p className="mt-4 text-sm leading-6 text-[#8d7a60]">{analysisDisabledReason}</p>
          ) : null}

          {quickJumpFindings.length > 0 ? (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                <FileText className="size-3.5 text-[#6b5b46]" strokeWidth={2.4} />
                Quick jump
              </div>
              <div className="flex flex-wrap gap-2">
                {quickJumpFindings.map((finding) => (
                  <button
                    className="rounded-full border border-[#e2d5bf] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#574833] transition-colors hover:bg-[#fff2d3]"
                    key={finding.id}
                    onClick={() => {
                      if (playbackVideoRef.current) {
                        playbackVideoRef.current.currentTime = finding.startMs / 1000;
                        void playbackVideoRef.current.play().catch(() => {});
                      }
                    }}
                    type="button"
                  >
                    {finding.timestampLabel} · {finding.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          {activeReview ? (
            <section className={panelClassName("overflow-hidden p-0")}>
              <div className="bg-[#171717] px-5 py-5 text-white sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill
                    icon={<CheckCircle2 className="size-3.5" strokeWidth={2.4} />}
                    label="Review ready"
                    tone="positive"
                  />
                  <StatusPill
                    icon={<Sparkles className="size-3.5" strokeWidth={2.4} />}
                    label={`${activeReview.cards.length} visuals`}
                    tone="neutral"
                  />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#f7cb70]">
                  Session verdict
                </p>
                <p className="mt-3 text-2xl font-extrabold leading-tight">
                  {activeReview.summary}
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[20px] bg-white/8 px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/60">
                      Findings
                    </p>
                    <p className="mt-2 text-2xl font-extrabold">{activeReview.findings.length}</p>
                  </div>
                  <div className="rounded-[20px] bg-white/8 px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/60">
                      Strengths
                    </p>
                    <p className="mt-2 text-2xl font-extrabold">{activeReview.strengths.length}</p>
                  </div>
                  <div className="rounded-[20px] bg-white/8 px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/60">
                      Priorities
                    </p>
                    <p className="mt-2 text-2xl font-extrabold">{activeReview.priorities.length}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 px-5 py-5 sm:px-6">
                {spotlightCard ? (
                  <div className="overflow-hidden rounded-[24px] border border-[#eadfcb] bg-white shadow-[0_18px_36px_-24px_rgba(98,77,50,0.26)]">
                    <Image
                      alt={spotlightCard.title}
                      className="aspect-[4/3] w-full object-cover"
                      height={600}
                      src={spotlightCard.dataUrl}
                      unoptimized
                      width={800}
                    />
                    <div className="px-4 py-4">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                        Spotlight card
                      </p>
                      <p className="mt-2 text-base font-extrabold text-foreground">
                        {spotlightCard.title}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[#6b5b46]">
                        {spotlightCard.prompt}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                  <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#8d7a60]">
                    Focus next
                  </p>
                  <div className="mt-3 space-y-3">
                    {activeReview.priorities.length > 0 ? (
                      activeReview.priorities.map((priority) => (
                        <p className="text-[18px] leading-8 text-[#6b5b46]" key={priority}>
                          {priority}
                        </p>
                      ))
                    ) : (
                      <p className="text-[18px] leading-8 text-[#6b5b46]">
                        Gemini did not return any priorities for this session.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ) : connectionState === "ended" ? (
            <section className={panelClassName("p-5 sm:p-6")}>
              <div className="rounded-[26px] bg-[#171717] px-5 py-5 text-white">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#f7cb70]">
                  Analysis pipeline
                </p>
                <p className="mt-3 text-2xl font-extrabold leading-tight">
                  {reviewState.status === "uploading"
                    ? "Uploading the replay clip."
                    : reviewState.status === "reviewing"
                      ? "Gemini and Nano Banana are working."
                      : reviewState.status === "error"
                        ? "The review failed."
                        : recordingState.status === "finalizing"
                          ? "Finalizing the local replay."
                          : "End the session to unlock analysis."}
                </p>
                <p className="mt-4 text-sm leading-6 text-white/70">
                  {reviewState.status === "error"
                    ? reviewState.errorMessage ?? "Check the technical trace for the model error."
                    : coachStatusMessage}
                </p>
              </div>

              <div className="mt-4 grid gap-3">
                <StateSnapshotCard
                  detail={
                    recordingState.recordingUrl
                      ? `${formatBytes(recordingState.recordingBytes)} · ${normalizeMimeType(recordingState.mimeType)}`
                      : recordingState.status === "finalizing"
                        ? "Still packaging the browser recording."
                        : "No replay clip is ready yet."
                  }
                  icon={<Video className="size-5" strokeWidth={2.2} />}
                  label="Replay clip"
                  tone={
                    recordingState.recordingUrl
                      ? "positive"
                      : recordingState.errorMessage
                        ? "warning"
                        : "neutral"
                  }
                  value={
                    recordingState.recordingUrl ? "Ready" : humanizeToken(recordingState.status)
                  }
                />
                <StateSnapshotCard
                  detail="Gemini 3.1 Flash Lite writes the timestamps and coaching language."
                  icon={<FileText className="size-5" strokeWidth={2.2} />}
                  label="Gemini review"
                  tone={
                    reviewState.status === "ready"
                      ? "positive"
                      : reviewState.status === "error"
                        ? "warning"
                        : "neutral"
                  }
                  value={humanizeToken(reviewState.status)}
                />
                <StateSnapshotCard
                  detail="Nano Banana 2 generates the personalized improvement visuals."
                  icon={<Sparkles className="size-5" strokeWidth={2.2} />}
                  label="Visual cards"
                  tone={
                    reviewState.status === "ready"
                      ? "positive"
                      : reviewState.status === "error"
                        ? "warning"
                        : "neutral"
                  }
                  value={reviewState.status === "ready" ? "Ready" : "Waiting"}
                />
              </div>
            </section>
          ) : (
            <section className={panelClassName("p-5 sm:p-6")}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8d7a60]">
                    Live readout
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold text-foreground">
                    What the camera sees
                  </h3>
                </div>
                <StatusPill
                  icon={
                    coachConnectionState === "connecting" ? (
                      <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2.4} />
                    ) : coachConnectionState === "live" ? (
                      <Radio className="size-3.5" strokeWidth={2.4} />
                    ) : coachConnectionState === "error" ? (
                      <AlertCircle className="size-3.5" strokeWidth={2.4} />
                    ) : (
                      <CheckCircle2 className="size-3.5" strokeWidth={2.4} />
                    )
                  }
                  label={
                    coachConnectionState === "connecting"
                      ? "Watching"
                      : coachConnectionState === "live"
                        ? "Live state"
                        : coachConnectionState === "error"
                          ? "Blocked"
                          : "Idle"
                  }
                  tone={
                    coachConnectionState === "live"
                      ? "positive"
                      : coachConnectionState === "error"
                        ? "warning"
                        : "neutral"
                  }
                />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <StateSnapshotCard
                  detail="Structured from the latest rolling clip."
                  icon={<PawPrint className="size-5" strokeWidth={2.2} />}
                  label="Dog posture"
                  tone={dogStateTone(latestObservation?.payload.dogState ?? "unknown")}
                  value={humanizeToken(latestObservation?.payload.dogState ?? "unknown")}
                />
                <StateSnapshotCard
                  detail="This is the handler movement Overshoot is currently tracking."
                  icon={<PersonStanding className="size-5" strokeWidth={2.2} />}
                  label="Handler motion"
                  tone={handlerStateTone(latestObservation?.payload.handlerState ?? "unknown")}
                  value={humanizeToken(latestObservation?.payload.handlerState ?? "unknown")}
                />
                <StateSnapshotCard
                  detail={visibilityState.detail}
                  icon={<ScanSearch className="size-5" strokeWidth={2.2} />}
                  label="Framing"
                  tone={visibilityState.tone}
                  value={visibilityState.title}
                />
                <ConfidenceMeter confidence={latestObservation?.confidence ?? null} />
              </div>

              <div className="mt-4 rounded-[24px] bg-[#fbf6eb] px-4 py-4">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                  Scene note
                </p>
                <p className="mt-2 text-sm leading-6 text-[#6b5b46]">{liveStateSummary}</p>
              </div>

              <div className="mt-4 grid gap-3">
                <div className="rounded-[24px] border border-[#eadfcb] bg-white px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                      Recent moments
                    </p>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                      Overshoot
                    </p>
                  </div>
                  <div className="mt-3 space-y-3">
                    {recentMoments.length > 0 ? (
                      recentMoments.map((event) => (
                        <div
                          className="rounded-[18px] bg-[#fbf6eb] px-3 py-3"
                          key={event.id}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-extrabold text-foreground">
                              {event.summary}
                            </p>
                            <span className="rounded-full bg-[#161616] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
                              {formatElapsedMs(event.startMs)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm leading-6 text-[#6b5b46]">
                        No meaningful sit-stay moment has been derived yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-[24px] bg-[#171717] px-4 py-4 text-white">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#f7cb70]">
                    Coach cue
                  </p>
                  <p className="mt-3 text-xl font-extrabold leading-tight" aria-live="polite">
                    {latestHint?.text ??
                      "No live hint yet. Gemini only speaks when the scene is obvious enough."}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-white/70">{coachStatusMessage}</p>
                </div>
              </div>

              {coachError ? (
                <div className="mt-4 rounded-[22px] border border-[#f4dfb8] bg-[#fff4dc] px-4 py-4 text-sm leading-6 text-[#8a6323]">
                  {coachError}
                </div>
              ) : null}
            </section>
          )}
        </aside>
      </div>

      <section className={panelClassName("p-5 sm:p-6")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8d7a60]">
              Review
            </p>
            <h3 className="mt-2 text-3xl font-extrabold text-foreground">
              Analysis and improvement visuals
            </h3>
            <p className="mt-3 text-sm leading-6 text-[#6b5b46]">
              After the session, this becomes the single place to understand what happened, jump to the right moment, and see what to fix next.
            </p>
          </div>
          {canRunReview ? (
            <button
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd2bc] bg-[#fff7e7] px-5 py-3 text-sm font-extrabold text-[#53442c] transition-colors hover:bg-[#fff0ca]"
              onClick={() => {
                if (recordingBlobRef.current) {
                  void runReview(recordingBlobRef.current, true);
                }
              }}
              type="button"
            >
              {reviewState.status === "uploading" || reviewState.status === "reviewing" ? (
                <LoaderCircle className="size-4 animate-spin" strokeWidth={2.4} />
              ) : (
                <RefreshCcw className="size-4" strokeWidth={2.4} />
              )}
              {activeReview ? "Regenerate review" : "Run review now"}
            </button>
          ) : null}
        </div>

        <div className="mt-6">
          {reviewState.status === "idle" && connectionState !== "ended" ? (
            <div className="rounded-[24px] border border-dashed border-[#eadfcb] bg-[#fbf6eb] px-5 py-6">
              <p className="text-sm font-extrabold text-foreground">
                End the session to unlock replay, timestamps, and generated visuals.
              </p>
              <p className="mt-2 text-sm leading-6 text-[#6b5b46]">
                The live page stays focused on practice. Once you stop, Gemini and Nano Banana take over here.
              </p>
            </div>
          ) : null}

          {reviewState.status === "uploading" || reviewState.status === "reviewing" ? (
            <div className="rounded-[26px] bg-[#171717] px-6 py-6 text-white">
              <div className="flex items-center gap-3">
                <LoaderCircle className="size-5 animate-spin text-[#f7cb70]" strokeWidth={2.4} />
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#f7cb70]">
                    {reviewState.status === "uploading" ? "Uploading clip" : "Running models"}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-white/70">
                    {reviewState.status === "uploading"
                      ? "Sending the recorded session to the review route."
                      : "Gemini 3.1 Flash Lite is analyzing the video and Nano Banana 2 is generating cards."}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {reviewState.status === "error" ? (
            <div className="rounded-[26px] border border-[#f4dfb8] bg-[#fff4dc] px-6 py-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-5 text-[#8a6323]" strokeWidth={2.4} />
                <div>
                  <p className="text-sm font-extrabold text-[#6d4e16]">Review failed</p>
                  <p className="mt-2 text-sm leading-6 text-[#8a6323]">
                    {reviewState.errorMessage ??
                      "The review did not finish. Check the debug console for the exact model error."}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {reviewState.status === "ready" && activeReview ? (
            <div className="grid gap-5 xl:grid-cols-[minmax(340px,0.92fr)_minmax(0,1.08fr)]">
              <div className="space-y-5">
                <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                    <Sparkles className="size-4 text-[#6b5b46]" strokeWidth={2.4} />
                    Improvement visuals
                  </div>
                  <div className="mt-4 space-y-4">
                    {activeReview.cards.length > 0 ? (
                      <>
                        {spotlightCard ? (
                          <div className="overflow-hidden rounded-[24px] border border-[#eadfcb] bg-white shadow-[0_18px_36px_-24px_rgba(98,77,50,0.2)]">
                            <Image
                              alt={spotlightCard.title}
                              className="aspect-[4/3] w-full object-cover"
                              height={600}
                              src={spotlightCard.dataUrl}
                              unoptimized
                              width={800}
                            />
                            <div className="px-4 py-4">
                              <p className="text-base font-extrabold text-foreground">
                                {spotlightCard.title}
                              </p>
                              <p className="mt-2 text-sm leading-6 text-[#6b5b46]">
                                {spotlightCard.prompt}
                              </p>
                            </div>
                          </div>
                        ) : null}

                        {supportingCards.length > 0 ? (
                          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                            {supportingCards.map((card) => (
                              <div
                                className="overflow-hidden rounded-[22px] border border-[#eadfcb] bg-white"
                                key={card.id}
                              >
                                <Image
                                  alt={card.title}
                                  className="aspect-[4/3] w-full object-cover"
                                  height={600}
                                  src={card.dataUrl}
                                  unoptimized
                                  width={800}
                                />
                                <div className="px-4 py-4">
                                  <p className="text-sm font-extrabold text-foreground">
                                    {card.title}
                                  </p>
                                  <p className="mt-2 text-sm leading-6 text-[#6b5b46]">
                                    {card.prompt}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <EmptyBlock
                        title="No cards generated"
                        body="Nano Banana did not return image bytes for this review run."
                      />
                    )}
                  </div>
                </div>

                <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                  <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#8d7a60]">
                    <Upload className="size-4 text-[#6b5b46]" strokeWidth={2.4} />
                    Next session plan
                  </div>
                  <div className="mt-4 space-y-3">
                    {activeReview.nextSessionPlan.length > 0 ? (
                      activeReview.nextSessionPlan.map((step) => (
                        <p className="text-[18px] leading-8 text-[#6b5b46]" key={step}>
                          {step}
                        </p>
                      ))
                    ) : (
                      <p className="text-[18px] leading-8 text-[#6b5b46]">
                        No next-session steps were returned for this run.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                    <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#8d7a60]">
                      What went well
                    </p>
                    <div className="mt-4 space-y-3">
                      {activeReview.strengths.length > 0 ? (
                        activeReview.strengths.map((strength) => (
                          <p className="text-[18px] leading-8 text-[#6b5b46]" key={strength}>
                            {strength}
                          </p>
                        ))
                      ) : (
                        <p className="text-[18px] leading-8 text-[#6b5b46]">
                          No strengths were returned for this run.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                    <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#8d7a60]">
                      Main priorities
                    </p>
                    <div className="mt-4 space-y-3">
                      {activeReview.priorities.length > 0 ? (
                        activeReview.priorities.map((priority) => (
                          <p className="text-[18px] leading-8 text-[#6b5b46]" key={priority}>
                            {priority}
                          </p>
                        ))
                      ) : (
                        <p className="text-[18px] leading-8 text-[#6b5b46]">
                          No priorities were returned for this run.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-[24px] bg-[#fbf6eb] px-5 py-5">
                  <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#8d7a60]">
                    <FileText className="size-4 text-[#6b5b46]" strokeWidth={2.4} />
                    Timestamped findings
                  </div>
                  <div className="mt-4 space-y-3">
                    {activeReview.findings.length > 0 ? (
                      activeReview.findings.map((finding) => (
                        <button
                          className="w-full rounded-[20px] bg-white px-4 py-4 text-left transition-colors hover:bg-[#fff2d3]"
                          key={finding.id}
                          onClick={() => {
                            if (playbackVideoRef.current) {
                              playbackVideoRef.current.currentTime = finding.startMs / 1000;
                              void playbackVideoRef.current.play().catch(() => {});
                            }
                          }}
                          type="button"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[22px] font-extrabold leading-tight text-foreground">
                                {finding.title}
                              </p>
                              <p className="mt-3 text-[18px] leading-8 text-[#6b5b46]">
                                {finding.summary}
                              </p>
                              <p className="mt-3 text-[17px] font-medium leading-8 text-[#6b5b46]">
                                {finding.action}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#161616] px-3.5 py-1.5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-white">
                              {finding.timestampLabel}
                            </span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <EmptyBlock
                        title="No findings returned"
                        body="Gemini did not return timestamped findings for this review run."
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className={panelClassName("p-5 sm:p-6")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8d7a60]">
              Technical trace
            </p>
            <h3 className="mt-2 text-2xl font-extrabold text-foreground">
              LiveKit, Overshoot, Gemini, and Nano Banana
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#6b5b46]">
              Logs live down here on purpose. Open them when you need to inspect pipeline behavior, not while you are trying to understand the training session.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-[20px] bg-[#fbf6eb] px-4 py-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                LiveKit
              </p>
              <p className="mt-2 text-sm text-[#6b5b46]">{connectionState}</p>
            </div>
            <div className="rounded-[20px] bg-[#fbf6eb] px-4 py-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8d7a60]">
                Review
              </p>
              <p className="mt-2 text-sm text-[#6b5b46]">{reviewState.status}</p>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-full border border-[#dfd2bc] bg-[#fff7e7] px-5 py-3 text-sm font-extrabold text-[#53442c] transition-colors hover:bg-[#fff0ca]"
              onClick={() => setDebugExpanded((current) => !current)}
              type="button"
            >
              {debugExpanded ? (
                <ChevronUp className="size-4" strokeWidth={2.4} />
              ) : (
                <ChevronDown className="size-4" strokeWidth={2.4} />
              )}
              {debugExpanded ? "Hide logs" : "Show logs"}
            </button>
          </div>
        </div>

        {debugExpanded ? (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["all", "livekit", "overshoot", "gemini", "nanobanana", "review", "system"] as DebugFilter[]).map(
                (filter) => (
                  <LogFilterPill
                    active={debugFilter === filter}
                    key={filter}
                    label={filter}
                    onClick={() => setDebugFilter(filter)}
                  />
                ),
              )}
            </div>

            <div className="mt-4 max-h-[640px] space-y-3 overflow-y-auto pr-1">
              {visibleDebugEntries.length > 0 ? (
                visibleDebugEntries.map((entry) => <DebugRow entry={entry} key={entry.id} />)
              ) : (
                <EmptyBlock
                  title="No logs yet"
                  body="As soon as the room connects, every useful event and model trace will show up here."
                />
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-[22px] bg-[#fbf6eb] px-4 py-4 text-sm leading-6 text-[#6b5b46]">
            {debugEntries.length > 0
              ? `${debugEntries.length} trace entries are available if you want to inspect the pipeline.`
              : "No logs yet. They will appear here as soon as the room and models start working."}
          </div>
        )}
      </section>

      {connectionError ? (
        <div className="rounded-[22px] border border-[#f4dfb8] bg-[#fff4dc] px-5 py-4 text-sm leading-6 text-[#8a6323]">
          {connectionError}
        </div>
      ) : null}

      {recordingState.status === "unsupported" ? (
        <div className="rounded-[22px] border border-[#f4dfb8] bg-[#fff4dc] px-5 py-4 text-sm leading-6 text-[#8a6323]">
          The live room is working, but this browser cannot create a local replay clip, so Gemini review cannot run here.
        </div>
      ) : null}

      {recordingState.errorMessage ? (
        <div className="rounded-[22px] border border-[#f4dfb8] bg-[#fff4dc] px-5 py-4 text-sm leading-6 text-[#8a6323]">
          {recordingState.errorMessage}
        </div>
      ) : null}
    </div>
  );
}
