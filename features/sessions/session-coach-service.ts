import { getDb } from "@/lib/sqlite";

import type { SessionCoachEvent, SessionCoachHint } from "@/features/sessions/session-coach-schema";

type InsertCoachEventInput = Omit<SessionCoachEvent, "id" | "createdAt"> & {
  id: string;
  createdAt: string;
};

type InsertCoachHintInput = Omit<SessionCoachHint, "id" | "createdAt"> & {
  id: string;
  createdAt: string;
};

export async function insertSessionCoachEvent(input: InsertCoachEventInput) {
  const db = getDb();
  const statement = db.prepare(
    `
      INSERT INTO session_events (
        id,
        session_id,
        source,
        type,
        summary,
        start_ms,
        end_ms,
        confidence,
        payload_json,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  statement.run(
    input.id,
    input.sessionId,
    input.source,
    input.type,
    input.summary,
    input.startMs,
    input.endMs,
    input.confidence,
    JSON.stringify({
      severity: input.severity,
      ...input.payload,
    }),
    input.createdAt,
  );
}

export async function insertSessionCoachHint(input: InsertCoachHintInput) {
  const db = getDb();
  const statement = db.prepare(
    `
      INSERT INTO session_hints (
        id,
        session_id,
        hint_type,
        text,
        confidence,
        created_ms,
        trigger_event_ids,
        payload_json,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  statement.run(
    input.id,
    input.sessionId,
    input.hintType,
    input.text,
    input.confidence,
    input.createdMs,
    JSON.stringify(input.triggerEventIds),
    JSON.stringify(input.payload),
    input.createdAt,
  );
}
