/**
 * Atlas model lineup, routed directly through Groq.
 *
 * Zeus and Poseidon use separate Groq-hosted foundation models:
 * Zeus uses GPT-OSS 120B; Poseidon uses GPT-OSS 20B.
 */

export const MODEL_IDS = ["prime", "titan", "zeus", "poseidon"] as const;
export type ModelId = (typeof MODEL_IDS)[number];
export type ReasoningEffort = "low" | "medium" | "high";

export interface ModelConfig {
  id: ModelId;
  name: string;
  tagline: string;
  description: string;
  groqModel: string;
  reasoningEffort: ReasoningEffort;
  maxOutputTokens: number;
  temperature: number;
  supportsResearch: boolean;
}

export const MODELS: Record<ModelId, ModelConfig> = {
  prime: {
    id: "prime",
    name: "Prime",
    tagline: "Our most capable reasoning profile",
    description: "Frontier-style reasoning for complex architecture, difficult code and multi-step analysis.",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "high",
    maxOutputTokens: 8192,
    temperature: 1,
    supportsResearch: false,
  },
  titan: {
    id: "titan",
    name: "Titan",
    tagline: "Strong all-rounder for real work",
    description: "A capable Qwen 3.8 model tuned for nuanced writing, coding and analysis.",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "medium",
    maxOutputTokens: 8192,
    temperature: 0.7,
    supportsResearch: false,
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    tagline: "Deep reasoning, free",
    description: "GPT-OSS 120B for demanding questions, careful analysis and more involved problem-solving.",
    groqModel: "openai/gpt-oss-120b",
    reasoningEffort: "high",
    maxOutputTokens: 8192,
    temperature: 0.7,
    supportsResearch: true,
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    tagline: "Light and fast, free",
    description: "GPT-OSS 20B for fast, lightweight answers and everyday questions.",
    groqModel: "openai/gpt-oss-20b",
    reasoningEffort: "low",
    maxOutputTokens: 4096,
    temperature: 0.7,
    supportsResearch: true,
  },
};

export const MODEL_ORDER: ModelId[] = ["prime", "titan", "zeus", "poseidon"];

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && (MODEL_IDS as readonly string[]).includes(value);
}
