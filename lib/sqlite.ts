import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";

import Database from "better-sqlite3";

import { env } from "@/lib/env";

declare global {
  var __dogTrainingCoachDb: Database.Database | undefined;
}

function getDbPath() {
  if (isAbsolute(env.SQLITE_PATH)) {
    return env.SQLITE_PATH;
  }

  return resolve(process.cwd(), env.SQLITE_PATH);
}

function initializeSchema(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  db.exec(`
    CREATE TABLE IF NOT EXISTS owners (
      id TEXT PRIMARY KEY,
      cookie_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dogs (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      breed TEXT NOT NULL,
      age_months INTEGER,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS dogs_owner_id_idx ON dogs(owner_id);

    CREATE TABLE IF NOT EXISTS drill_packs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      intro_steps TEXT NOT NULL,
      starter_card_asset_ids TEXT NOT NULL,
      overshoot_prompt TEXT NOT NULL,
      live_hint_rubric TEXT NOT NULL,
      review_rubric TEXT NOT NULL,
      success_criteria TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS training_sessions (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      dog_id TEXT NOT NULL,
      drill_pack_id TEXT NOT NULL,
      status TEXT NOT NULL,
      livekit_room TEXT NOT NULL,
      participant_identity TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE CASCADE,
      FOREIGN KEY (dog_id) REFERENCES dogs(id) ON DELETE CASCADE,
      FOREIGN KEY (drill_pack_id) REFERENCES drill_packs(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS training_sessions_owner_id_idx
      ON training_sessions(owner_id);
    CREATE INDEX IF NOT EXISTS training_sessions_dog_id_idx
      ON training_sessions(dog_id);
    CREATE INDEX IF NOT EXISTS training_sessions_started_at_idx
      ON training_sessions(started_at);

    CREATE TABLE IF NOT EXISTS session_events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      source TEXT NOT NULL,
      type TEXT NOT NULL,
      summary TEXT NOT NULL,
      start_ms INTEGER NOT NULL,
      end_ms INTEGER,
      confidence REAL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS session_events_session_id_idx
      ON session_events(session_id);
    CREATE INDEX IF NOT EXISTS session_events_start_ms_idx
      ON session_events(session_id, start_ms);

    CREATE TABLE IF NOT EXISTS session_hints (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      hint_type TEXT NOT NULL,
      text TEXT NOT NULL,
      confidence REAL,
      created_ms INTEGER NOT NULL,
      trigger_event_ids TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS session_hints_session_id_idx
      ON session_hints(session_id);
    CREATE INDEX IF NOT EXISTS session_hints_created_ms_idx
      ON session_hints(session_id, created_ms);

    CREATE TABLE IF NOT EXISTS session_reviews (
      session_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      payload_json TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
    );
  `);
}

export function getDb() {
  if (global.__dogTrainingCoachDb) {
    return global.__dogTrainingCoachDb;
  }

  const dbPath = getDbPath();
  mkdirSync(dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  initializeSchema(db);

  global.__dogTrainingCoachDb = db;

  return db;
}
