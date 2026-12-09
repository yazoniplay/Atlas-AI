import "server-only";
import OpenAI from "openai";
import { appUrl, requireEnv } from "@/lib/env";

let client: OpenAI | null = null;

/** One server-only OpenRouter client for every Atlas model. */
export function getOpenRouterClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: requireEnv("OPENROUTER_API_KEY"),
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": appUrl(),
        "X-Title": "Atlas AI",
      },
      timeout: 90_000,
      maxRetries: 1,
    });
  }
  return client;
}
