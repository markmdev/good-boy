import { mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, join } from "node:path";

import { FileState, GoogleGenAI, createPartFromUri } from "@google/genai";

import { getDrillPackRecordById } from "@/features/drill-packs/drill-pack-service";
import type { SessionReview, SessionReviewCard } from "@/features/sessions/session-review-schema";
import { createId } from "@/lib/ids";
import { env } from "@/lib/env";
import { parseModelJson } from "@/lib/json/parse-model-json";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const SESSION_REVIEW_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "summary",
    "strengths",
    "priorities",
    "findings",
    "nextSessionPlan",
    "cardBriefs",
  ],
  properties: {
    summary: { type: "string", maxLength: 280 },
    strengths: {
      type: "array",
      maxItems: 3,
      items: { type: "string", maxLength: 140 },
    },
    priorities: {
      type: "array",
      maxItems: 3,
      items: { type: "string", maxLength: 140 },
    },
    findings: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "timestampLabel", "summary", "action"],
        properties: {
          title: { type: "string", maxLength: 120 },
          timestampLabel: {
            type: "string",
            description: "MM:SS timestamp in the video.",
            pattern: "^[0-5]?\\d:[0-5]\\d$",
          },
          summary: { type: "string", maxLength: 220 },
          action: { type: "string", maxLength: 160 },
        },
      },
    },
    nextSessionPlan: {
      type: "array",
      maxItems: 4,
      items: { type: "string", maxLength: 160 },
    },
    cardBriefs: {
      type: "array",
      maxItems: 2,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "prompt"],
        properties: {
          title: { type: "string", maxLength: 80 },
          prompt: { type: "string", maxLength: 300 },
        },
      },
    },
  },
} as const;

type SessionReviewModelOutput = {
  summary: string;
  strengths: string[];
  priorities: string[];
  findings: Array<{
    title: string;
    timestampLabel: string;
    summary: string;
    action: string;
  }>;
  nextSessionPlan: string[];
  cardBriefs: Array<{
    title: string;
    prompt: string;
  }>;
};

export type ReviewDebugEntry = {
  id: string;
  source: "system" | "gemini" | "nanobanana";
  direction: "input" | "output" | "event" | "error";
  title: string;
  detail: string;
};

function timestampLabelToMs(label: string) {
  const [minutesText, secondsText] = label.split(":");
  const minutes = Number(minutesText);
  const seconds = Number(secondsText);

  if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) {
    return 0;
  }

  return (minutes * 60 + seconds) * 1000;
}

function toDataUrl(mimeType: string, base64: string) {
  return `data:${mimeType};base64,${base64}`;
}

function normalizeVideoMimeType(mimeType: string) {
  return mimeType.split(";")[0]?.trim() || "video/webm";
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

type GenerateSessionReviewInput = {
  sessionId: string;
  dogName: string;
  drillPackId: string;
  recordingFile: File;
};

export async function generateSessionReview({
  sessionId,
  dogName,
  drillPackId,
  recordingFile,
}: GenerateSessionReviewInput): Promise<{
  review: SessionReview;
  debugEntries: ReviewDebugEntry[];
}> {
  const debugEntries: ReviewDebugEntry[] = [];
  const drillPack = await getDrillPackRecordById(drillPackId);

  if (!drillPack) {
    throw new Error(`Drill pack not found: ${drillPackId}`);
  }

  const normalizedMimeType = normalizeVideoMimeType(recordingFile.type);
  const fileExtension =
    extname(recordingFile.name) || (normalizedMimeType.includes("mp4") ? ".mp4" : ".webm");
  const uploadPath = join(process.cwd(), "data", "uploads", `${sessionId}${fileExtension}`);

  await mkdir(dirname(uploadPath), { recursive: true });
  await writeFile(uploadPath, Buffer.from(await recordingFile.arrayBuffer()));

  debugEntries.push({
    id: createId("trace"),
    source: "system",
    direction: "event",
    title: "Recording staged",
    detail: `${normalizedMimeType} • ${Math.max(1, Math.round(recordingFile.size / 1024 / 1024))}MB`,
  });

  const uploadedFile = await ai.files.upload({
    file: uploadPath,
    config: {
      mimeType: normalizedMimeType,
    },
  });

  if (!uploadedFile.uri) {
    throw new Error("Gemini Files API did not return a file URI.");
  }

  if (!uploadedFile.name) {
    throw new Error("Gemini Files API did not return a file name.");
  }

  debugEntries.push({
    id: createId("trace"),
    source: "gemini",
    direction: "input",
    title: "Video uploaded",
    detail: `${uploadedFile.mimeType ?? normalizedMimeType} -> ${uploadedFile.uri}`,
  });

  let activeFile = uploadedFile;

  if (activeFile.state !== FileState.ACTIVE) {
    debugEntries.push({
      id: createId("trace"),
      source: "gemini",
      direction: "event",
      title: "Waiting for video processing",
      detail: `Initial state: ${activeFile.state ?? "unknown"}`,
    });

    const startedAt = Date.now();

    while (Date.now() - startedAt < 90_000) {
      await sleep(1500);
      activeFile = await ai.files.get({ name: uploadedFile.name });

      if (activeFile.state === FileState.ACTIVE) {
        break;
      }

      if (activeFile.state === FileState.FAILED) {
        throw new Error(
          activeFile.error?.message ?? "Gemini Files API failed to process the uploaded video.",
        );
      }
    }

    if (activeFile.state !== FileState.ACTIVE) {
      throw new Error(
        `Gemini Files API did not finish processing the video. Last state: ${activeFile.state ?? "unknown"}`,
      );
    }

    debugEntries.push({
      id: createId("trace"),
      source: "gemini",
      direction: "event",
      title: "Video active",
      detail: `File ${activeFile.name} is ready for review.`,
    });
  }

  const reviewPrompt = JSON.stringify({
    dogName,
    drillTitle: drillPack.title,
    reviewRubric: drillPack.reviewRubric,
    successCriteria: drillPack.successCriteria,
    request:
      "Return a concise sit-stay session review with MM:SS timestamps, practical actions, and two card prompts for next-session visuals.",
  });

  const reviewResponse = await ai.models.generateContent({
    model: env.GEMINI_REVIEW_MODEL,
    contents: [
      createPartFromUri(activeFile.uri ?? uploadedFile.uri, activeFile.mimeType ?? normalizedMimeType),
      reviewPrompt,
    ],
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: SESSION_REVIEW_RESPONSE_SCHEMA,
      temperature: 0.3,
      systemInstruction: [
        "You are reviewing a sit-stay dog training homework session for a casual dog owner.",
        "Return JSON only.",
        "Prefer specific, encouraging coaching language over generic praise.",
        "Every finding must point to a visible behavior in the video and include a practical fix.",
      ].join(" "),
    },
  });

  const rawReviewText = reviewResponse.text;

  if (!rawReviewText) {
    throw new Error("Gemini review response was empty.");
  }

  debugEntries.push({
    id: createId("trace"),
    source: "gemini",
    direction: "output",
    title: "Review response",
    detail: rawReviewText.slice(0, 600),
  });

  const parsedReview = parseModelJson<SessionReviewModelOutput>(rawReviewText, "Gemini review");
  const cardResults = await Promise.all(
    parsedReview.cardBriefs.map(async (brief) => {
      debugEntries.push({
        id: createId("trace"),
        source: "nanobanana",
        direction: "input",
        title: brief.title,
        detail: brief.prompt,
      });

      try {
        const imageResponse = await ai.models.generateContent({
          model: env.NANO_BANANA_MODEL,
          contents: `Create a clean dog-training instruction card. ${brief.prompt}`,
          config: {
            imageConfig: {
              aspectRatio: "4:3",
              imageSize: "2K",
            },
          },
        });
        const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(
          (part) => Boolean(part.inlineData?.data && part.inlineData.mimeType),
        );

        if (!imagePart?.inlineData?.data || !imagePart.inlineData.mimeType) {
          debugEntries.push({
            id: createId("trace"),
            source: "nanobanana",
            direction: "error",
            title: brief.title,
            detail: "No image bytes returned.",
          });
          return null;
        }

        debugEntries.push({
          id: createId("trace"),
          source: "nanobanana",
          direction: "output",
          title: brief.title,
          detail: `${imagePart.inlineData.mimeType} image generated`,
        });

        return {
          id: createId("card"),
          title: brief.title,
          prompt: brief.prompt,
          mimeType: imagePart.inlineData.mimeType,
          dataUrl: toDataUrl(imagePart.inlineData.mimeType, imagePart.inlineData.data),
        } satisfies SessionReviewCard;
      } catch (error) {
        debugEntries.push({
          id: createId("trace"),
          source: "nanobanana",
          direction: "error",
          title: brief.title,
          detail: error instanceof Error ? error.message : "Nano Banana request failed.",
        });
        return null;
      }
    }),
  );

  const cards = cardResults.filter((card): card is SessionReviewCard => card !== null);

  const now = new Date().toISOString();

  return {
    review: {
      status: "ready",
      summary: parsedReview.summary,
      strengths: parsedReview.strengths,
      priorities: parsedReview.priorities,
      findings: parsedReview.findings.map((finding) => ({
        id: createId("finding"),
        title: finding.title,
        timestampLabel: finding.timestampLabel,
        startMs: timestampLabelToMs(finding.timestampLabel),
        summary: finding.summary,
        action: finding.action,
      })),
      nextSessionPlan: parsedReview.nextSessionPlan,
      cards,
      createdAt: now,
      updatedAt: now,
      errorMessage: null,
    },
    debugEntries,
  };
}
