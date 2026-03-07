import { createId } from "@/lib/ids";

import type { OvershootObservation, SessionCoachEvent } from "@/features/sessions/session-coach-schema";

export type CoachSessionState = {
  repIndex: number;
  repActive: boolean;
  repStartedSettled: boolean;
  repHadCreep: boolean;
  repHadBreak: boolean;
  failureStreak: number;
  cleanRepCount: number;
  lastObservation: OvershootObservation | null;
  lastHintAtMs: number | null;
  hintCooldownMs: number;
};

export const INITIAL_COACH_SESSION_STATE: CoachSessionState = {
  repIndex: 0,
  repActive: false,
  repStartedSettled: true,
  repHadCreep: false,
  repHadBreak: false,
  failureStreak: 0,
  cleanRepCount: 0,
  lastObservation: null,
  lastHintAtMs: null,
  hintCooldownMs: 12_000,
};

type ReduceObservationInput = {
  sessionId: string;
  elapsedMs: number;
  observation: OvershootObservation;
  state: CoachSessionState;
};

type ReduceObservationResult = {
  nextState: CoachSessionState;
  derivedEvents: SessionCoachEvent[];
};

function createDerivedEvent(
  sessionId: string,
  type: SessionCoachEvent["type"],
  severity: SessionCoachEvent["severity"],
  summary: string,
  startMs: number,
  confidence: number,
  payload: Record<string, unknown>,
): SessionCoachEvent {
  return {
    id: createId("evt"),
    sessionId,
    source: "reducer",
    type,
    summary,
    startMs,
    endMs: null,
    confidence,
    severity,
    payload,
    createdAt: new Date().toISOString(),
  };
}

export function reduceOvershootObservation({
  sessionId,
  elapsedMs,
  observation,
  state,
}: ReduceObservationInput): ReduceObservationResult {
  const nextState: CoachSessionState = {
    ...state,
    lastObservation: observation,
  };
  const derivedEvents: SessionCoachEvent[] = [];
  const priorObservation = state.lastObservation;
  const dogWasSettled =
    priorObservation?.dogState === "settled" || observation.dogState === "settled";

  if (observation.handlerState === "stepping_away" && !state.repActive) {
    nextState.repIndex += 1;
    nextState.repActive = true;
    nextState.repStartedSettled = dogWasSettled;
    nextState.repHadCreep = false;
    nextState.repHadBreak = false;

    if (!dogWasSettled) {
      derivedEvents.push(
        createDerivedEvent(
          sessionId,
          "rep_started_before_settle",
          "warning",
          "Started the rep before the dog looked fully settled.",
          elapsedMs,
          observation.confidence,
          {
            repIndex: nextState.repIndex,
            dogState: observation.dogState,
            handlerState: observation.handlerState,
          },
        ),
      );
    }
  }

  if (
    nextState.repActive &&
    observation.dogState === "creeping" &&
    !nextState.repHadCreep
  ) {
    nextState.repHadCreep = true;
    derivedEvents.push(
      createDerivedEvent(
        sessionId,
        "dog_creeping",
        "warning",
        "The dog started creeping forward during the hold.",
        elapsedMs,
        observation.confidence,
        {
          repIndex: nextState.repIndex,
          dogState: observation.dogState,
        },
      ),
    );
  }

  if (
    nextState.repActive &&
    observation.dogState === "broke" &&
    !nextState.repHadBreak
  ) {
    nextState.repHadBreak = true;
    nextState.repActive = false;
    nextState.failureStreak += 1;
    derivedEvents.push(
      createDerivedEvent(
        sessionId,
        "dog_broke_position",
        "warning",
        "The dog broke position before the rep was finished.",
        elapsedMs,
        observation.confidence,
        {
          repIndex: nextState.repIndex,
          failureStreak: nextState.failureStreak,
        },
      ),
    );
  }

  if (
    nextState.repActive &&
    observation.handlerState === "returning" &&
    !nextState.repHadBreak
  ) {
    nextState.repActive = false;
    nextState.failureStreak = 0;
    nextState.cleanRepCount += 1;
    derivedEvents.push(
      createDerivedEvent(
        sessionId,
        "clean_rep_completed",
        "positive",
        "The handler returned while the dog still held position.",
        elapsedMs,
        observation.confidence,
        {
          repIndex: nextState.repIndex,
          cleanRepCount: nextState.cleanRepCount,
        },
      ),
    );
  }

  return {
    nextState,
    derivedEvents,
  };
}

export function canRequestLiveHint(
  state: CoachSessionState,
  event: SessionCoachEvent,
  elapsedMs: number,
) {
  if (state.lastHintAtMs !== null && elapsedMs - state.lastHintAtMs < state.hintCooldownMs) {
    return false;
  }

  if (event.type === "clean_rep_completed") {
    return state.cleanRepCount % 2 === 1;
  }

  return true;
}

export function noteLiveHintSent(
  state: CoachSessionState,
  elapsedMs: number,
  cooldownMs: number,
): CoachSessionState {
  return {
    ...state,
    lastHintAtMs: elapsedMs,
    hintCooldownMs: cooldownMs,
  };
}
