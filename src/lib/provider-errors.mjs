export function getProviderErrorMessage(status, message = "") {
  if (status === 401 || status === 403) {
    return "Atlas's model provider rejected the server credentials. The Atlas team needs to check the model API configuration.";
  }
  if (status === 404) {
    return "The selected AI model is currently unavailable. Try another model while Atlas is being fixed.";
  }
  if (status === 400) {
    return "The selected model rejected this request. Try again or switch models.";
  }
  if (status === 429) {
    if (/tokens per day|daily token|\bTPD\b/i.test(message)) {
      return "This Atlas model has reached its daily provider token allowance. This is separate from your Atlas five-hour allowance. Switch to another available model or try again after the provider's reset window.";
    }
    if (/tokens per minute|\bTPM\b/i.test(message)) {
      return "This Atlas model is temporarily handling too many tokens. Wait briefly and try again, or switch models.";
    }
    return "The AI provider is temporarily rate-limiting this model. Please try again shortly.";
  }
  if (typeof status === "number" && status >= 500) {
    return "The AI provider is temporarily unavailable. Please try again shortly.";
  }
  return "Atlas hit an internal error while generating this response. Please try again.";
}
