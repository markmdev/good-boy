import type { DrillPackRecord } from "@/features/drill-packs/drill-pack-schema";

const now = new Date();

export const sitStayPack: DrillPackRecord = {
  _id: "sit_stay",
  title: "Sit-Stay",
  description:
    "Practice duration and stillness without rushing distance before your dog is ready.",
  introSteps: [
    "Start close to your dog and wait for a full beat of stillness before moving.",
    "Take one or two calm steps away, then return before your dog breaks.",
    "Reward the hold, not the break. End easy reps while your dog is still winning.",
  ],
  starterCardAssetIds: [],
  overshootPrompt:
    "Analyze a sit-stay dog training clip and return only compact JSON matching the requested schema. No markdown, no prose, no explanation, no extra keys. Keep notes empty or under 12 words. If the dog or handler cannot be read confidently, use 'unknown' and an empty notes string.",
  liveHintRubric: [
    "Prefer one short coaching point over a paragraph.",
    "Bias toward easier criteria after repeated failures.",
    "Only give live hints when the mistake is visually obvious.",
  ],
  reviewRubric: [
    "Highlight whether the handler waited for stillness before stepping away.",
    "Call out creeping, breaks, and clean successful reps with timestamps.",
    "Recommend one simpler next-session progression.",
  ],
  successCriteria: [
    "Dog stays planted until the owner returns.",
    "Owner starts the rep only after visible stillness.",
    "Rewards happen before the dog fails.",
  ],
  createdAt: now,
  updatedAt: now,
};
