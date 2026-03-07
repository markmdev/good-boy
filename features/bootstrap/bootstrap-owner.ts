import { getDb } from "@/lib/sqlite";
import { createId } from "@/lib/ids";

export const OWNER_COOKIE_NAME = "dtc_owner_id";
export const OWNER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

type OwnerRecord = {
  _id: string;
  cookieId: string;
  createdAt: Date;
};

export async function ensureOwner(ownerIdFromCookie?: string) {
  const db = await getDb();
  const findOwnerStatement = db.prepare<[string], OwnerRecord>(
    `
      SELECT id AS _id, cookie_id AS cookieId, created_at AS createdAt
      FROM owners
      WHERE id = ?
    `,
  );
  const createOwnerStatement = db.prepare(
    `
      INSERT INTO owners (id, cookie_id, created_at)
      VALUES (?, ?, ?)
    `,
  );

  if (ownerIdFromCookie) {
    const existingOwner = findOwnerStatement.get(ownerIdFromCookie);

    if (existingOwner) {
      return {
        ownerId: existingOwner._id,
        created: false,
      };
    }
  }

  const ownerId = createId("owner");
  const createdAt = new Date().toISOString();

  createOwnerStatement.run(ownerId, ownerId, createdAt);

  return {
    ownerId,
    created: true,
  };
}
