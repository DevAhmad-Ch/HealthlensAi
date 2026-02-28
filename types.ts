export interface SymptomAnalysis {
  severity: 'low' | 'medium' | 'high' | 'unknown';
  possible_causes: string[];
  reasoning: string[];
  next_steps: {
    step: string;
    category: 'home_care' | 'medical_consult' | 'immediate_attention';
  }[];
  suggested_questions: string[];
  disclaimer: string;
}

export interface AnalysisState {
  isLoading: boolean;
  error: string | null;
  result: SymptomAnalysis | null;
}

export type FileData = {
  id: string; // Added ID for removing specific images
  file: File;
  previewUrl: string;
  base64: string;
};