import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveProviderConfig,
  getProviderRequestOptions,
  getProviderStreamOptions,
} from "../src/lib/provider-routing.mjs";

const zeus = {
  name: "Zeus",
  provider: "gemini",
  providerModel: "gemini-3.5-flash-lite",
  providerModelEnv: "GEMINI_ZEUS_MODEL",
  groqModel: "openai/gpt-oss-120b",
};
const prime = {
  name: "Prime",
  provider: "nvidia",
  providerModel: "deepseek-ai/deepseek-v4-pro",
  providerModelEnv: "NVIDIA_PRIME_MODEL",
  groqModel: "qwen/qwen3.8-27b",
};

test("uses Gemini for Zeus when the Gemini key is configured", () => {
  assert.deepEqual(
    resolveProviderConfig(zeus, { GEMINI_API_KEY: "test-key" }),
    {
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      apiKeyEnv: "GEMINI_API_KEY",
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      tokenLimitField: "max_tokens",
      fallbackUsed: false,
    },
  );
});

test("supports a model ID override without changing application code", () => {
  const result = resolveProviderConfig(zeus, {
    GEMINI_API_KEY: "test-key",
    GEMINI_ZEUS_MODEL: "gemini-model-override",
  });
  assert.equal(result.model, "gemini-model-override");
});

test("uses NVIDIA for Prime when the NVIDIA key is configured", () => {
  const result = resolveProviderConfig(prime, { NVIDIA_API_KEY: "test-key" });
  assert.equal(result.provider, "nvidia");
  assert.equal(result.model, "deepseek-ai/deepseek-v4-pro");
  assert.equal(result.apiKeyEnv, "NVIDIA_API_KEY");
  assert.equal(result.fallbackUsed, false);
});

test("falls back to the legacy Groq model only when the preferred key is absent", () => {
  const result = resolveProviderConfig(zeus, { GROQ_API_KEY: "test-key" });
  assert.equal(result.provider, "groq");
  assert.equal(result.model, "openai/gpt-oss-120b");
  assert.equal(result.fallbackUsed, true);
});

test("does not fall back after selecting a configured preferred provider", () => {
  const result = resolveProviderConfig(prime, {
    NVIDIA_API_KEY: "test-key",
    GROQ_API_KEY: "fallback-key",
  });
  assert.equal(result.provider, "nvidia");
  assert.equal(result.fallbackUsed, false);
});

test("reports the exact missing server-side provider configuration", () => {
  assert.throws(
    () => resolveProviderConfig(zeus, {}),
    /Set GEMINI_API_KEY or GROQ_API_KEY/,
  );
});

test("uses Gemini-compatible token, reasoning, and temperature parameters", () => {
  assert.deepEqual(
    getProviderRequestOptions("gemini", {
      maxOutputTokens: 4096,
      temperature: 0.2,
      reasoningEffort: "high",
    }),
    { max_tokens: 4096, reasoning_effort: "high" },
  );
});

test("uses NVIDIA-compatible token and sampling parameters", () => {
  assert.deepEqual(
    getProviderRequestOptions("nvidia", {
      maxOutputTokens: 8192,
      temperature: 0.25,
      reasoningEffort: "high",
    }),
    { max_tokens: 8192, temperature: 0.25 },
  );
});

test("preserves Groq completion limits, reasoning, and usage streaming", () => {
  assert.deepEqual(
    getProviderRequestOptions("groq", {
      maxOutputTokens: 2048,
      temperature: 0,
      reasoningEffort: "low",
    }),
    { max_completion_tokens: 2048, temperature: 0, reasoning_effort: "low" },
  );
  assert.deepEqual(getProviderStreamOptions("groq"), {
    stream_options: { include_usage: true },
  });
});

test("does not send provider-specific streaming extensions to Gemini or NVIDIA", () => {
  assert.deepEqual(getProviderStreamOptions("gemini"), {});
  assert.deepEqual(getProviderStreamOptions("nvidia"), {});
});
