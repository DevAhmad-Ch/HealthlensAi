export type NextStepCategory = "self_care" | "clinician" | "urgent_care";

export interface NextStep {
  step: string;
  category: NextStepCategory;
}

export interface HealthInformation {
  summary: string;
  possible_explanations: string[];
  next_steps: NextStep[];
  questions_for_clinician: string[];
  disclaimer: string;
}

export interface ImageInput {
  mimeType: string;
  data: string;
}

export interface FilePreview {
  file: File;
  previewUrl: string;
}
