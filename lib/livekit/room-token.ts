import { AccessToken } from "livekit-server-sdk";

import { env } from "@/lib/env";

type SessionParticipantTokenInput = {
  roomName: string;
  participantIdentity: string;
  participantName: string;
  canPublish?: boolean;
  canPublishData?: boolean;
  canSubscribe?: boolean;
};

export function buildSessionRoomName(sessionId: string) {
  return `dogcoach-${sessionId}`;
}

export function buildSessionParticipantIdentity(sessionId: string) {
  return `handler-${sessionId}`;
}

export async function createSessionParticipantToken({
  roomName,
  participantIdentity,
  participantName,
  canPublish = true,
  canPublishData = true,
  canSubscribe = true,
}: SessionParticipantTokenInput) {
  const token = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: participantIdentity,
    name: participantName,
    ttl: env.SESSION_MAX_DURATION_SECONDS + 60,
  });

  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish,
    canSubscribe,
    canPublishData,
  });

  return token.toJwt();
}

export function buildSessionAnalysisIdentity(sessionId: string) {
  return `coach-${sessionId}`;
}

export async function createSessionAnalysisToken(roomName: string, sessionId: string) {
  return createSessionParticipantToken({
    roomName,
    participantIdentity: buildSessionAnalysisIdentity(sessionId),
    participantName: "Dog Coach Analysis Worker",
    canPublish: false,
    canPublishData: false,
    canSubscribe: true,
  });
}
