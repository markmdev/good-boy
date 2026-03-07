import {
  createSessionSchema,
  type CreateSessionInput,
  type SessionStatus,
  type TrainingSession,
  type TrainingSessionRecord,
  type TrainingSessionUpdate,
} from "@/features/sessions/session-schema";
import { getDb } from "@/lib/sqlite";

type SessionRow = {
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

type CreateTrainingSessionOptions = {
  sessionId: string;
  livekitRoom: string;
  participantIdentity: string;
};

function toTrainingSession(record: TrainingSessionRecord): TrainingSession {
  return {
    id: record._id,
    ownerId: record.ownerId,
    dogId: record.dogId,
    dogName: record.dogName,
    drillPackId: record.drillPackId,
    drillTitle: record.drillTitle,
    status: record.status,
    livekitRoom: record.livekitRoom,
    participantIdentity: record.participantIdentity,
    startedAt: record.startedAt,
    endedAt: record.endedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function toTrainingSessionRecord(row: SessionRow): TrainingSessionRecord {
  return {
    _id: row.id,
    ownerId: row.ownerId,
    dogId: row.dogId,
    dogName: row.dogName,
    drillPackId: row.drillPackId,
    drillTitle: row.drillTitle,
    status: row.status,
    livekitRoom: row.livekitRoom,
    participantIdentity: row.participantIdentity,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createTrainingSession(
  ownerId: string,
  input: CreateSessionInput,
  options: CreateTrainingSessionOptions,
) {
  const parsedInput = createSessionSchema.parse(input);
  const db = getDb();
  const dogStatement = db.prepare<
    [string, string],
    {
      id: string;
      name: string;
    }
  >(
    `
      SELECT id, name
      FROM dogs
      WHERE id = ? AND owner_id = ?
    `,
  );
  const drillPackStatement = db.prepare<
    [string],
    {
      id: string;
      title: string;
    }
  >(
    `
      SELECT id, title
      FROM drill_packs
      WHERE id = ?
    `,
  );
  const insertSessionStatement = db.prepare(
    `
      INSERT INTO training_sessions (
        id,
        owner_id,
        dog_id,
        drill_pack_id,
        status,
        livekit_room,
        participant_identity,
        started_at,
        ended_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  const dog = dogStatement.get(parsedInput.dogId, ownerId);

  if (!dog) {
    throw new Error("The selected dog does not belong to this owner.");
  }

  const drillPack = drillPackStatement.get(parsedInput.drillPackId);

  if (!drillPack) {
    throw new Error(`Drill pack not found: ${parsedInput.drillPackId}`);
  }

  const sessionId = options.sessionId;
  const now = new Date().toISOString();

  insertSessionStatement.run(
    sessionId,
    ownerId,
    dog.id,
    drillPack.id,
    "live",
    options.livekitRoom,
    options.participantIdentity,
    now,
    null,
    now,
    now,
  );

  return toTrainingSession({
    _id: sessionId,
    ownerId,
    dogId: dog.id,
    dogName: dog.name,
    drillPackId: drillPack.id,
    drillTitle: drillPack.title,
    status: "live",
    livekitRoom: options.livekitRoom,
    participantIdentity: options.participantIdentity,
    startedAt: now,
    endedAt: null,
    createdAt: now,
    updatedAt: now,
  });
}

export async function getTrainingSessionForOwner(sessionId: string, ownerId: string) {
  const db = getDb();
  const getSessionStatement = db.prepare<[string, string], SessionRow>(
    `
      SELECT
        sessions.id AS id,
        sessions.owner_id AS ownerId,
        sessions.dog_id AS dogId,
        dogs.name AS dogName,
        sessions.drill_pack_id AS drillPackId,
        drill_packs.title AS drillTitle,
        sessions.status AS status,
        sessions.livekit_room AS livekitRoom,
        sessions.participant_identity AS participantIdentity,
        sessions.started_at AS startedAt,
        sessions.ended_at AS endedAt,
        sessions.created_at AS createdAt,
        sessions.updated_at AS updatedAt
      FROM training_sessions AS sessions
      INNER JOIN dogs ON dogs.id = sessions.dog_id
      INNER JOIN drill_packs ON drill_packs.id = sessions.drill_pack_id
      WHERE sessions.id = ? AND sessions.owner_id = ?
    `,
  );
  const row = getSessionStatement.get(sessionId, ownerId);

  if (!row) {
    return null;
  }

  return toTrainingSession(toTrainingSessionRecord(row));
}

export async function completeTrainingSessionForOwner(
  sessionId: string,
  ownerId: string,
): Promise<TrainingSessionUpdate | null> {
  const db = getDb();
  const now = new Date().toISOString();
  const updateStatement = db.prepare<[string, string, string, string, string]>(
    `
      UPDATE training_sessions
      SET status = ?, ended_at = ?, updated_at = ?
      WHERE id = ? AND owner_id = ?
    `,
  );
  const result = updateStatement.run("complete", now, now, sessionId, ownerId);

  if (result.changes === 0) {
    return null;
  }

  return {
    status: "complete",
    endedAt: now,
    updatedAt: now,
  };
}
