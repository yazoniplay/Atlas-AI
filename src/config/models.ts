/**
 * Atlas model lineup. Each Atlas label has a preferred provider and a
 * compatible Groq fallback so existing deployments keep working during setup.
 */
export const MODEL_IDS = ["prime", "titan", "zeus", "poseidon"] as const;
export type ModelId = (typeof MODEL_IDS)[number];
export type ReasoningEffort = "low" | "medium" | "high";
export type ModelProviderId = "gemini" | "nvidia";

export interface ModelConfig {
  id: ModelId;
  name: string;
  tagline: string;
  description: string;
  provider: ModelProviderId;
  providerModel: string;
  providerModelEnv: string;
  groqModel: string;
  reasoningEffort: ReasoningEffort;
  maxOutputTokens: number;
  temperature: number;
}

export const MODELS: Record<ModelId, ModelConfig> = {
  prime: {
    id: "prime",
    name: "Prime",
    tagline: "Our most capable coding and reasoning profile",
    description: "A high-capability model for demanding coding, architecture, and multi-step analysis.",
    provider: "nvidia",
    providerModel: "deepseek-ai/deepseek-v4-pro",
    providerModelEnv: "NVIDIA_PRIME_MODEL",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "high",
    maxOutputTokens: 24_576,
    temperature: 0.3,
  },
  titan: {
    id: "titan",
    name: "Titan",
    tagline: "A strong model for everyday work",
    description: "A capable general-purpose model for writing, coding, and nuanced analysis.",
    provider: "nvidia",
    providerModel: "z-ai/glm-5.3",
    providerModelEnv: "NVIDIA_TITAN_MODEL",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "medium",
    maxOutputTokens: 16_384,
    temperature: 0.4,
  },
  zeus: {
    id: "zeus",
    name: "Zeus",
    tagline: "Fast reasoning for everyday questions",
    description: "Gemini Flash-Lite for fast, cost-conscious reasoning and focused coding tasks.",
    provider: "gemini",
    providerModel: "gemini-3.5-flash-lite",
    providerModelEnv: "GEMINI_ZEUS_MODEL",
    groqModel: "openai/gpt-oss-120b",
    reasoningEffort: "high",
    maxOutputTokens: 8_192,
    temperature: 0.7,
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    tagline: "Lightweight and responsive",
    description: "A compact model for quick answers, simple tasks, and low-latency chat.",
    provider: "nvidia",
    providerModel: "nvidia/nemotron-3.5-bolt-e4b",
    providerModelEnv: "NVIDIA_POSEIDON_MODEL",
    groqModel: "openai/gpt-oss-20b",
    reasoningEffort: "low",
    maxOutputTokens: 4_096,
    temperature: 0.7,
  },
};

export const MODEL_ORDER: ModelId[] = ["prime", "titan", "zeus", "poseidon"];

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && (MODEL_IDS as readonly string[]).includes(value);
}
