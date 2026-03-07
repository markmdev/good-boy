import { z } from "zod";

export const coachDogStateSchema = z.enum([
  "settled",
  "fidgeting",
  "creeping",
  "broke",
  "unknown",
]);

export const coachHandlerStateSchema = z.enum([
  "idle",
  "prepping",
  "stepping_away",
  "holding",
  "returning",
  "rewarding",
  "unknown",
]);

export const overshootObservationSchema = z.object({
  dogVisible: z.boolean(),
  handlerVisible: z.boolean(),
  dogState: coachDogStateSchema,
  handlerState: coachHandlerStateSchema,
  confidence: z.number().min(0).max(1),
  notes: z.string().trim().max(80).default(""),
});

export type OvershootObservation = z.infer<typeof overshootObservationSchema>;

export const coachEventTypeSchema = z.enum([
  "clip_observation",
  "rep_started_before_settle",
  "dog_creeping",
  "dog_broke_position",
  "clean_rep_completed",
]);

export type CoachEventType = z.infer<typeof coachEventTypeSchema>;

export const coachEventSourceSchema = z.enum(["overshoot", "reducer"]);

export type CoachEventSource = z.infer<typeof coachEventSourceSchema>;

export const coachEventSeveritySchema = z.enum(["neutral", "warning", "positive"]);

export type CoachEventSeverity = z.infer<typeof coachEventSeveritySchema>;

export type SessionCoachEvent = {
  id: string;
  sessionId: string;
  source: CoachEventSource;
  type: CoachEventType;
  summary: string;
  startMs: number;
  endMs: number | null;
  confidence: number | null;
  severity: CoachEventSeverity;
  payload: Record<string, unknown>;
  createdAt: string;
};

export type SessionCoachHint = {
  id: string;
  sessionId: string;
  hintType: string;
  text: string;
  confidence: number | null;
  createdMs: number;
  triggerEventIds: string[];
  payload: Record<string, unknown>;
  createdAt: string;
};

export const geminiLiveHintSchema = z.object({
  sendHint: z.boolean(),
  hintType: z.string().trim().min(1),
  hintText: z.string().trim().min(1).max(180),
  confidence: z.number().min(0).max(1),
  cooldownSeconds: z.number().int().min(8).max(30),
});

export type GeminiLiveHint = z.infer<typeof geminiLiveHintSchema>;

export const OVERSHOOT_SIT_STAY_OUTPUT_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "dogVisible",
    "handlerVisible",
    "dogState",
    "handlerState",
    "confidence",
    "notes",
  ],
  properties: {
    dogVisible: { type: "boolean" },
    handlerVisible: { type: "boolean" },
    dogState: {
      type: "string",
      enum: ["settled", "fidgeting", "creeping", "broke", "unknown"],
    },
    handlerState: {
      type: "string",
      enum: [
        "idle",
        "prepping",
        "stepping_away",
        "holding",
        "returning",
        "rewarding",
        "unknown",
      ],
    },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    notes: { type: "string", maxLength: 80 },
  },
} as const;
