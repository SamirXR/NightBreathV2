export const aiModes = ["home", "toolkit", "dashboard", "pulse", "map", "signals"] as const;

export type AiMode = (typeof aiModes)[number];

export interface AiInsightResponse {
  answer: string;
  mode: AiMode;
  model: string;
  generatedAt: string;
}
