/**
 * The Atlas model lineup.
 *
 * Each model is a display name mapped to an OpenRouter model ID. To swap the
 * underlying model, change `openrouterModel` here — nothing else needs to move.
 * Browse IDs at https://openrouter.ai/models.
 *
 * Which plans can use which model lives in `config/plans.ts`.
 */

export const MODEL_IDS = ["prime", "titan", "zeus", "poseidon"] as const;
export type ModelId = (typeof MODEL_IDS)[number];

export interface ModelConfig {
  id: ModelId;
  name: string;
  /** One-line summary shown in the model picker. */
  tagline: string;
  /** Longer copy for the landing page lineup. */
  description: string;
  openrouterModel: string;
  /** Hard ceiling on completion tokens per reply (spending safeguard). */
  maxOutputTokens: number;
  temperature: number;
}

export const MODELS: Record<ModelId, ModelConfig> = {
  prime: {
    id: "prime",
    name: "Prime",
    tagline: "Our most capable model",
    description:
      "The flagship. Deep reasoning, long documents, hard code and careful writing.",
    openrouterModel: "anthropic/claude-opus-5.5",
    maxOutputTokens: 8192,
    temperature: 0.7,
  },
  titan: {
    id: "titan",
    name: "Titan",
    tagline: "Strong all-rounder for real work",
    description:
      "Fast and sharp across writing, analysis and coding. The everyday workhorse.",
    openrouterModel: "anthropic/claude-sonnet-5.5",
    maxOutputTokens: 8192,
    temperature: 0.7,
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    tagline: "Quick, capable, free",
    description:
      "Snappy answers with a huge context window. Great for questions and drafts.",
    openrouterModel: "deepseek/deepseek-v4.1-flash",
    maxOutputTokens: 4096,
    temperature: 0.7,
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    tagline: "Light and fast, free",
    description:
      "A lightweight second opinion. Efficient for summaries and everyday tasks.",
    openrouterModel: "openai/gpt-6-luna",
    maxOutputTokens: 4096,
    temperature: 0.7,
  },
};

/** Display order in the picker and on the landing page (best first). */
export const MODEL_ORDER: ModelId[] = ["prime", "titan", "zeus", "poseidon"];

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && (MODEL_IDS as readonly string[]).includes(value);
}
