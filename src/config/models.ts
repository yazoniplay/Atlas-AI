/**
 * Atlas model lineup, routed directly through Groq.
 *
 * Model IDs are Groq-hosted production models. Plan access is configured in
 * config/plans.ts; provider credentials never leave the server.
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
  groqModel: string;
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
      "The flagship. Strong reasoning for complex problems, serious coding and careful writing.",
    groqModel: "openai/gpt-oss-120b",
    maxOutputTokens: 8192,
    temperature: 0.6,
  },
  titan: {
    id: "titan",
    name: "Titan",
    tagline: "Strong all-rounder for real work",
    description:
      "Fast and capable across writing, analysis and coding. The everyday workhorse.",
    groqModel: "llama-3.3-70b-versatile",
    maxOutputTokens: 8192,
    temperature: 0.7,
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    tagline: "Quick, capable, free",
    description:
      "A fast reasoning model for questions, explanations and everyday work.",
    groqModel: "openai/gpt-oss-20b",
    maxOutputTokens: 4096,
    temperature: 0.6,
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    tagline: "Light and fast, free",
    description:
      "A lightweight model for summaries, short answers and simple tasks.",
    groqModel: "llama-3.1-8b-instant",
    maxOutputTokens: 4096,
    temperature: 0.7,
  },
};

/** Display order in the picker and on the landing page (best first). */
export const MODEL_ORDER: ModelId[] = ["prime", "titan", "zeus", "poseidon"];

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && (MODEL_IDS as readonly string[]).includes(value);
}
