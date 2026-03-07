import { getDb } from "@/lib/sqlite";
import type { DrillPack, DrillPackRecord } from "@/features/drill-packs/drill-pack-schema";
import { sitStayPack } from "@/features/drill-packs/sit-stay-pack";

function parseTextArray(value: string) {
  const parsed = JSON.parse(value) as unknown;

  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
    throw new Error("Drill pack JSON field is invalid.");
  }

  return parsed;
}

function toDrillPack(record: DrillPackRecord): DrillPack {
  return {
    id: record._id,
    title: record.title,
    description: record.description,
    introSteps: record.introSteps,
    starterCardAssetIds: record.starterCardAssetIds,
    liveHintRubric: record.liveHintRubric,
    reviewRubric: record.reviewRubric,
    successCriteria: record.successCriteria,
  };
}

function toDrillPackRecord(record: {
  id: string;
  title: string;
  description: string;
  intro_steps: string;
  starter_card_asset_ids: string;
  overshoot_prompt: string;
  live_hint_rubric: string;
  review_rubric: string;
  success_criteria: string;
  created_at: string;
  updated_at: string;
}): DrillPackRecord {
  return {
    _id: record.id,
    title: record.title,
    description: record.description,
    introSteps: parseTextArray(record.intro_steps),
    starterCardAssetIds: parseTextArray(record.starter_card_asset_ids),
    overshootPrompt: record.overshoot_prompt,
    liveHintRubric: parseTextArray(record.live_hint_rubric),
    reviewRubric: parseTextArray(record.review_rubric),
    successCriteria: parseTextArray(record.success_criteria),
    createdAt: new Date(record.created_at),
    updatedAt: new Date(record.updated_at),
  };
}

export async function ensureCoreDrillPacks() {
  const db = await getDb();
  const upsertDrillPackStatement = db.prepare(
    `
      INSERT INTO drill_packs (
        id,
        title,
        description,
        intro_steps,
        starter_card_asset_ids,
        overshoot_prompt,
        live_hint_rubric,
        review_rubric,
        success_criteria,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        intro_steps = excluded.intro_steps,
        starter_card_asset_ids = excluded.starter_card_asset_ids,
        overshoot_prompt = excluded.overshoot_prompt,
        live_hint_rubric = excluded.live_hint_rubric,
        review_rubric = excluded.review_rubric,
        success_criteria = excluded.success_criteria,
        updated_at = excluded.updated_at
    `,
  );

  upsertDrillPackStatement.run(
    sitStayPack._id,
    sitStayPack.title,
    sitStayPack.description,
    JSON.stringify(sitStayPack.introSteps),
    JSON.stringify(sitStayPack.starterCardAssetIds),
    sitStayPack.overshootPrompt,
    JSON.stringify(sitStayPack.liveHintRubric),
    JSON.stringify(sitStayPack.reviewRubric),
    JSON.stringify(sitStayPack.successCriteria),
    sitStayPack.createdAt.toISOString(),
    sitStayPack.updatedAt.toISOString(),
  );
}

export async function listDrillPacks() {
  const db = await getDb();
  const listDrillPacksStatement = db.prepare<
    [],
    {
      id: string;
      title: string;
      description: string;
      intro_steps: string;
      starter_card_asset_ids: string;
      overshoot_prompt: string;
      live_hint_rubric: string;
      review_rubric: string;
      success_criteria: string;
      created_at: string;
      updated_at: string;
    }
  >(
    `
      SELECT *
      FROM drill_packs
      ORDER BY title ASC
    `,
  );
  const records = listDrillPacksStatement.all().map(toDrillPackRecord);

  return records.map(toDrillPack);
}

export async function getDrillPackById(drillPackId: string) {
  const record = await getDrillPackRecordById(drillPackId);

  if (!record) {
    return null;
  }

  return toDrillPack(record);
}

export async function getDrillPackRecordById(drillPackId: string) {
  const db = await getDb();
  const getDrillPackStatement = db.prepare<
    [string],
    {
      id: string;
      title: string;
      description: string;
      intro_steps: string;
      starter_card_asset_ids: string;
      overshoot_prompt: string;
      live_hint_rubric: string;
      review_rubric: string;
      success_criteria: string;
      created_at: string;
      updated_at: string;
    }
  >(
    `
      SELECT *
      FROM drill_packs
      WHERE id = ?
    `,
  );
  const record = getDrillPackStatement.get(drillPackId);

  if (!record) {
    return null;
  }

  return toDrillPackRecord(record);
}
