import { z } from "zod";

export const createDogSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Dog name is required.")
    .max(80, "Dog name is too long."),
  breed: z
    .string()
    .trim()
    .max(80, "Breed is too long.")
    .optional()
    .default(""),
  ageMonths: z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) {
      return null;
    }

    return Number(value);
  }, z.number().int().min(0).max(600).nullable()),
  notes: z
    .string()
    .trim()
    .max(500, "Notes are too long.")
    .optional()
    .default(""),
});

export type CreateDogInput = z.infer<typeof createDogSchema>;

export type DogRecord = {
  _id: string;
  ownerId: string;
  name: string;
  breed: string;
  ageMonths: number | null;
  notes: string;
  createdAt: Date;
};

export type Dog = {
  id: string;
  name: string;
  breed: string;
  ageMonths: number | null;
  notes: string;
};
