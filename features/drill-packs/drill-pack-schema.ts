export type DrillPackRecord = {
  _id: string;
  title: string;
  description: string;
  introSteps: string[];
  starterCardAssetIds: string[];
  overshootPrompt: string;
  liveHintRubric: string[];
  reviewRubric: string[];
  successCriteria: string[];
  createdAt: Date;
  updatedAt: Date;
};

export type DrillPack = {
  id: string;
  title: string;
  description: string;
  introSteps: string[];
  starterCardAssetIds: string[];
  liveHintRubric: string[];
  reviewRubric: string[];
  successCriteria: string[];
};
