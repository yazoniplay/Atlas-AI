/**
 * Public Atlas model catalogue. This module is imported by client components,
 * so it contains display metadata only—not provider names, model IDs, or API settings.
 */
export const MODEL_IDS = ["prime", "titan", "zeus", "poseidon"] as const;
export type ModelId = (typeof MODEL_IDS)[number];

export interface ModelConfig {
  id: ModelId;
  name: string;
  tagline: string;
  description: string;
}

export const MODELS: Record<ModelId, ModelConfig> = {
  prime: {
    id: "prime",
    name: "Prime",
    tagline: "Our most capable coding and reasoning profile",
    description: "High-capability reasoning for demanding coding, architecture, and multi-step analysis.",
  },
  titan: {
    id: "titan",
    name: "Titan",
    tagline: "A strong model for everyday work",
    description: "Balanced performance for writing, coding, and nuanced analysis.",
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    tagline: "Fast reasoning for everyday questions",
    description: "Fast, cost-conscious reasoning for everyday questions and focused coding tasks.",
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    tagline: "Lightweight and responsive",
    description: "A compact model for quick answers, simple tasks, and low-latency chat.",
  },
};

export const MODEL_ORDER: ModelId[] = ["prime", "titan", "zeus", "poseidon"];

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && (MODEL_IDS as readonly string[]).includes(value);
}
