import { StreamClient, type StreamInferenceResult } from "overshoot";

import { env } from "@/lib/env";

export function createOvershootClient() {
  return new StreamClient({
    apiKey: env.OVERSHOOT_API_KEY,
  });
}

export async function parseOvershootMessage(raw: unknown): Promise<StreamInferenceResult | null> {
  if (typeof raw === "string") {
    return JSON.parse(raw) as StreamInferenceResult;
  }

  if (raw instanceof Blob) {
    return JSON.parse(await raw.text()) as StreamInferenceResult;
  }

  if (raw instanceof ArrayBuffer) {
    return JSON.parse(new TextDecoder().decode(raw)) as StreamInferenceResult;
  }

  if (ArrayBuffer.isView(raw)) {
    return JSON.parse(new TextDecoder().decode(raw)) as StreamInferenceResult;
  }

  return null;
}
