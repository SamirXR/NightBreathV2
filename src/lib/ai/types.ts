export const aiModes = ["home", "toolkit", "pulse", "map", "signals"] as const;

export type AiMode = (typeof aiModes)[number];

export interface AiInsightResponse {
  answer: string;
  mode: AiMode;
  model: string;
  generatedAt: string;
  usedVisualContext?: boolean;
}
