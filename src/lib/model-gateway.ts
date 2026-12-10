import "server-only";

import OpenAI from "openai";
import type { ModelRoute } from "@/config/model-routes";
import { optionalEnv } from "@/lib/env";
import { getGroqClient } from "@/lib/groq";
import { resolveProviderConfig } from "@/lib/provider-routing.mjs";

const clients = new Map<string, OpenAI>();

function getCompatibleClient(provider: string, apiKey: string, baseURL: string): OpenAI {
  const cacheKey = provider + ":" + apiKey;
  const existing = clients.get(cacheKey);
  if (existing) return existing;

  const client = new OpenAI({
    apiKey,
    baseURL,
    timeout: 90_000,
    maxRetries: 1,
  });
  clients.set(cacheKey, client);
  return client;
}

/** Resolve one server-side model client without exposing provider details to the UI. */
export function getModelGateway(model: ModelRoute) {
  const config = resolveProviderConfig(model, process.env);

  if (config.provider === "groq") {
    return { ...config, client: getGroqClient() };
  }

  const apiKey = optionalEnv(config.apiKeyEnv);
  if (!apiKey) {
    throw new Error("The selected model provider is not configured.");
  }

  return {
    ...config,
    client: getCompatibleClient(config.provider, apiKey, config.baseURL),
  };
}
