import "server-only";

import type { ModelId } from "./models";

export type ModelProviderId = "gemini" | "nvidia";
export type ModelReasoningEffort = "low" | "medium" | "high";

export interface ModelRoute {
  provider: ModelProviderId;
  providerModel: string;
  providerModelEnv: string;
  groqModel: string;
  reasoningEffort: ModelReasoningEffort;
  maxOutputTokens: number;
  temperature: number;
}

/**
 * Private inference routing. Keep this server-only: public UI imports must
 * never bundle provider names, upstream model IDs, or inference settings.
 */
export const MODEL_ROUTES: Record<ModelId, ModelRoute> = {
  prime: {
    provider: "nvidia",
    providerModel: "deepseek-ai/deepseek-v4-pro",
    providerModelEnv: "NVIDIA_PRIME_MODEL",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "high",
    maxOutputTokens: 24_576,
    temperature: 0.3,
  },
  titan: {
    provider: "nvidia",
    providerModel: "z-ai/glm-5.3",
    providerModelEnv: "NVIDIA_TITAN_MODEL",
    groqModel: "qwen/qwen3.8-27b",
    reasoningEffort: "medium",
    maxOutputTokens: 16_384,
    temperature: 0.4,
  },
  zeus: {
    provider: "gemini",
    providerModel: "gemini-3.5-flash-lite",
    providerModelEnv: "GEMINI_ZEUS_MODEL",
    groqModel: "openai/gpt-oss-120b",
    reasoningEffort: "high",
    maxOutputTokens: 8_192,
    temperature: 0.7,
  },
  poseidon: {
    provider: "nvidia",
    providerModel: "nvidia/nemotron-3.5-bolt-e4b",
    providerModelEnv: "NVIDIA_POSEIDON_MODEL",
    groqModel: "openai/gpt-oss-20b",
    reasoningEffort: "low",
    maxOutputTokens: 4_096,
    temperature: 0.7,
  },
};
