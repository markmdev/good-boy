import { z } from "zod";

export const sessionReviewStatusSchema = z.enum([
  "idle",
  "uploading",
  "reviewing",
  "generating",
  "ready",
  "failed",
]);

export const sessionReviewFindingSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  timestampLabel: z.string().trim().min(1),
  startMs: z.number().int().nonnegative(),
  summary: z.string().trim().min(1),
  action: z.string().trim().min(1),
});

export const sessionReviewCardSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  prompt: z.string().trim().min(1),
  mimeType: z.string().trim().min(1),
  dataUrl: z.string().trim().min(1),
});

export const sessionReviewSchema = z.object({
  status: sessionReviewStatusSchema,
  summary: z.string().trim().default(""),
  strengths: z.array(z.string().trim().min(1)).default([]),
  priorities: z.array(z.string().trim().min(1)).default([]),
  findings: z.array(sessionReviewFindingSchema).default([]),
  nextSessionPlan: z.array(z.string().trim().min(1)).default([]),
  cards: z.array(sessionReviewCardSchema).default([]),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().trim().min(1),
  errorMessage: z.string().trim().nullable().default(null),
});

export type SessionReviewStatus = z.infer<typeof sessionReviewStatusSchema>;
export type SessionReviewFinding = z.infer<typeof sessionReviewFindingSchema>;
export type SessionReviewCard = z.infer<typeof sessionReviewCardSchema>;
export type SessionReview = z.infer<typeof sessionReviewSchema>;

export type SessionReviewRecord = {
  sessionId: string;
  status: SessionReviewStatus;
  payloadJson: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};
