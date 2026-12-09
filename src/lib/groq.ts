import "server-only";
import OpenAI from "openai";
import { requireEnv } from "@/lib/env";

let client: OpenAI | null = null;

/** Server-only Groq client using Groq's OpenAI-compatible chat endpoint. */
export function getGroqClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: requireEnv("GROQ_API_KEY"),
      baseURL: "https://api.groq.com/openai/v1",
      timeout: 90_000,
      maxRetries: 1,
    });
  }
  return client;
}
