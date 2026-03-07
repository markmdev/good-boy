import {
  sessionReviewSchema,
  type SessionReview,
  type SessionReviewRecord,
  type SessionReviewStatus,
} from "@/features/sessions/session-review-schema";
import { getDb } from "@/lib/sqlite";

type SessionReviewRow = {
  sessionId: string;
  status: SessionReviewStatus;
  payloadJson: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

function toSessionReviewRecord(row: SessionReviewRow): SessionReviewRecord {
  return {
    sessionId: row.sessionId,
    status: row.status,
    payloadJson: row.payloadJson,
    errorMessage: row.errorMessage,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toSessionReview(record: SessionReviewRecord): SessionReview {
  const payload = record.payloadJson
    ? (JSON.parse(record.payloadJson) as Record<string, unknown>)
    : {};

  return sessionReviewSchema.parse({
    ...payload,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    errorMessage: record.errorMessage,
  });
}

export async function getSessionReviewForOwner(sessionId: string, ownerId: string) {
  const db = getDb();
  const statement = db.prepare<[string, string], SessionReviewRow>(
    `
      SELECT
        reviews.session_id AS sessionId,
        reviews.status AS status,
        reviews.payload_json AS payloadJson,
        reviews.error_message AS errorMessage,
        reviews.created_at AS createdAt,
        reviews.updated_at AS updatedAt
      FROM session_reviews AS reviews
      INNER JOIN training_sessions AS sessions ON sessions.id = reviews.session_id
      WHERE reviews.session_id = ? AND sessions.owner_id = ?
    `,
  );
  const row = statement.get(sessionId, ownerId);

  if (!row) {
    return null;
  }

  return toSessionReview(toSessionReviewRecord(row));
}

type UpsertSessionReviewInput = {
  sessionId: string;
  status: SessionReviewStatus;
  payload?: Omit<SessionReview, "status" | "createdAt" | "updatedAt" | "errorMessage">;
  errorMessage?: string | null;
};

export async function upsertSessionReview({
  sessionId,
  status,
  payload,
  errorMessage = null,
}: UpsertSessionReviewInput) {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = db
    .prepare<[string], { createdAt: string }>(
      `
        SELECT created_at AS createdAt
        FROM session_reviews
        WHERE session_id = ?
      `,
    )
    .get(sessionId);
  const createdAt = existing?.createdAt ?? now;

  db.prepare(
    `
      INSERT INTO session_reviews (
        session_id,
        status,
        payload_json,
        error_message,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        status = excluded.status,
        payload_json = excluded.payload_json,
        error_message = excluded.error_message,
        updated_at = excluded.updated_at
    `,
  ).run(
    sessionId,
    status,
    payload ? JSON.stringify(payload) : null,
    errorMessage,
    createdAt,
    now,
  );

  return getSessionReviewById(sessionId);
}

export async function getSessionReviewById(sessionId: string) {
  const db = getDb();
  const row = db
    .prepare<[string], SessionReviewRow>(
      `
        SELECT
          session_id AS sessionId,
          status AS status,
          payload_json AS payloadJson,
          error_message AS errorMessage,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM session_reviews
        WHERE session_id = ?
      `,
    )
    .get(sessionId);

  if (!row) {
    return null;
  }

  return toSessionReview(toSessionReviewRecord(row));
}
