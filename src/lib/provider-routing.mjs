const PROVIDERS = Object.freeze({
  gemini: {
    apiKeyEnv: "GEMINI_API_KEY",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    tokenLimitField: "max_tokens",
  },
  nvidia: {
    apiKeyEnv: "NVIDIA_API_KEY",
    baseURL: "https://integrate.api.nvidia.com/v1",
    tokenLimitField: "max_tokens",
  },
  groq: {
    apiKeyEnv: "GROQ_API_KEY",
    baseURL: "https://api.groq.com/openai/v1",
    tokenLimitField: "max_completion_tokens",
  },
});

export function resolveProviderConfig(model, env = process.env) {
  if (!model || !Object.hasOwn(PROVIDERS, model.provider) || model.provider === "groq") {
    throw new Error("The selected Atlas model has an invalid provider configuration.");
  }

  const preferred = PROVIDERS[model.provider];
  const preferredKey = typeof env[preferred.apiKeyEnv] === "string"
    ? env[preferred.apiKeyEnv].trim()
    : "";
  const preferredModel = typeof env[model.providerModelEnv] === "string"
    ? env[model.providerModelEnv].trim()
    : "";

  if (preferredKey) {
    return {
      provider: model.provider,
      model: preferredModel || model.providerModel,
      apiKeyEnv: preferred.apiKeyEnv,
      baseURL: preferred.baseURL,
      tokenLimitField: preferred.tokenLimitField,
      fallbackUsed: false,
    };
  }

  const groqKey = typeof env.GROQ_API_KEY === "string" ? env.GROQ_API_KEY.trim() : "";
  if (groqKey && typeof model.groqModel === "string" && model.groqModel.trim()) {
    return {
      provider: "groq",
      model: model.groqModel,
      apiKeyEnv: PROVIDERS.groq.apiKeyEnv,
      baseURL: PROVIDERS.groq.baseURL,
      tokenLimitField: PROVIDERS.groq.tokenLimitField,
      fallbackUsed: true,
    };
  }

  throw new Error(
    "Set " + preferred.apiKeyEnv + " or GROQ_API_KEY to enable the " + model.name + " model.",
  );
}

export function getProviderRequestOptions(provider, options) {
  const maxOutputTokens = Math.max(1, Math.floor(options.maxOutputTokens));
  const result = provider === "groq"
    ? { max_completion_tokens: maxOutputTokens }
    : { max_tokens: maxOutputTokens };

  if (provider !== "gemini" && Number.isFinite(options.temperature)) {
    result.temperature = options.temperature;
  }

  if (provider === "gemini" || provider === "groq") {
    const allowedEfforts = ["low", "medium", "high"];
    result.reasoning_effort = allowedEfforts.includes(options.reasoningEffort)
      ? options.reasoningEffort
      : "medium";
  }

  return result;
}

export function getProviderStreamOptions(provider) {
  return provider === "groq" ? { stream_options: { include_usage: true } } : {};
}
