export type ProviderId = "gemini" | "nvidia" | "groq";
export type ReasoningEffort = "low" | "medium" | "high";

export interface RoutableModel {
  name?: string;
  provider: "gemini" | "nvidia";
  providerModel: string;
  providerModelEnv: string;
  groqModel: string;
}

export interface ResolvedProviderConfig {
  provider: ProviderId;
  model: string;
  apiKeyEnv: string;
  baseURL: string;
  tokenLimitField: "max_tokens" | "max_completion_tokens";
  fallbackUsed: boolean;
}

export function resolveProviderConfig(
  model: RoutableModel,
  env?: Record<string, string | undefined>,
): ResolvedProviderConfig;

export function getProviderRequestOptions(
  provider: ProviderId,
  options: {
    maxOutputTokens: number;
    temperature: number;
    reasoningEffort: ReasoningEffort;
  },
): {
  max_tokens?: number;
  max_completion_tokens?: number;
  temperature?: number;
  reasoning_effort?: ReasoningEffort;
};

export function getProviderStreamOptions(
  provider: ProviderId,
): { stream_options?: { include_usage: boolean } };
