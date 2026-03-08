import { z } from "zod";

const envSchema = z.object({
  SQLITE_PATH: z.string().default("data/dog-training-coach.sqlite"),
  LIVEKIT_URL: z.string().url(),
  LIVEKIT_API_KEY: z.string().min(1),
  LIVEKIT_API_SECRET: z.string().min(1),
  OVERSHOOT_API_KEY: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1),
  NANO_BANANA_MODEL: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  SESSION_MAX_DURATION_SECONDS: z.coerce.number().int().positive().default(180),
  GEMINI_LIVE_HINT_MODEL: z.string().default("gemini-3.1-flash-lite-preview"),
  GEMINI_REVIEW_MODEL: z.string().default("gemini-3.1-flash-lite-preview"),
  OVERSHOOT_LIVE_MODEL: z.string().default("Qwen/Qwen3.5-9B"),
  OVERSHOOT_MODEL: z
    .string()
    .default("Qwen/Qwen3-VL-30B-A3B-Instruct"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  throw new Error(
    `Invalid environment configuration: ${JSON.stringify(parsedEnv.error.flatten().fieldErrors)}`,
  );
}

export const env = parsedEnv.data;
