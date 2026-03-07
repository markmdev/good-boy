import { getDb } from "@/lib/sqlite";
import { createId } from "@/lib/ids";
import { createDogSchema, type CreateDogInput, type Dog, type DogRecord } from "@/features/dogs/dog-schema";

function toDog(record: DogRecord): Dog {
  return {
    id: record._id,
    name: record.name,
    breed: record.breed,
    ageMonths: record.ageMonths,
    notes: record.notes,
  };
}

export async function listDogsForOwner(ownerId: string) {
  const db = await getDb();
  const listDogsStatement = db.prepare<[string], DogRecord>(
    `
      SELECT
        id AS _id,
        owner_id AS ownerId,
        name,
        breed,
        age_months AS ageMonths,
        notes,
        created_at AS createdAt
      FROM dogs
      WHERE owner_id = ?
      ORDER BY created_at DESC
    `,
  );
  const records = listDogsStatement.all(ownerId);

  return records.map(toDog);
}

export async function createDog(ownerId: string, input: CreateDogInput) {
  const parsedInput = createDogSchema.parse(input);
  const db = await getDb();
  const createDogStatement = db.prepare(
    `
      INSERT INTO dogs (id, owner_id, name, breed, age_months, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
  );

  const record: DogRecord = {
    _id: createId("dog"),
    ownerId,
    name: parsedInput.name,
    breed: parsedInput.breed,
    ageMonths: parsedInput.ageMonths,
    notes: parsedInput.notes,
    createdAt: new Date(),
  };

  createDogStatement.run(
    record._id,
    record.ownerId,
    record.name,
    record.breed,
    record.ageMonths,
    record.notes,
    record.createdAt.toISOString(),
  );

  return toDog(record);
}
