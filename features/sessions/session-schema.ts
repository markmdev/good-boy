import { z } from "zod";

export const sessionStatusSchema = z.enum([
  "created",
  "live",
  "uploading",
  "reviewing",
  "complete",
  "failed",
]);

export const createSessionSchema = z.object({
  dogId: z.string().trim().min(1, "Choose a dog before starting a session."),
  drillPackId: z
    .string()
    .trim()
    .min(1, "Choose a drill pack before starting a session."),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export type TrainingSessionRecord = {
  _id: string;
  ownerId: string;
  dogId: string;
  dogName: string;
  drillPackId: string;
  drillTitle: string;
  status: SessionStatus;
  livekitRoom: string;
  participantIdentity: string;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TrainingSession = {
  id: string;
  ownerId: string;
  dogId: string;
  dogName: string;
  drillPackId: string;
  drillTitle: string;
  status: SessionStatus;
  livekitRoom: string;
  participantIdentity: string;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TrainingSessionUpdate = {
  status: SessionStatus;
  endedAt: string | null;
  updatedAt: string;
};
