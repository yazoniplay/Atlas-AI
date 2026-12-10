import test from "node:test";
import assert from "node:assert/strict";
import { getProviderErrorMessage } from "../src/lib/provider-errors.mjs";

test("explains daily provider token exhaustion separately from Atlas usage", () => {
  const message = getProviderErrorMessage(
    429,
    "Rate limit reached on tokens per day (TPD): Limit 200000, Used 197819.",
  );
  assert.match(message, /daily provider token allowance/i);
  assert.match(message, /separate from your Atlas five-hour allowance/i);
  assert.match(message, /Switch to another available model/i);
});

test("distinguishes per-minute provider throttling", () => {
  assert.match(
    getProviderErrorMessage(429, "Tokens per minute (TPM) limit reached."),
    /temporarily handling too many tokens/i,
  );
});

test("handles generic rate limits without claiming a daily quota was exhausted", () => {
  assert.match(
    getProviderErrorMessage(429, "Too many requests."),
    /temporarily rate-limiting/i,
  );
});

test("preserves useful status-specific provider messages", () => {
  assert.match(getProviderErrorMessage(401), /rejected the server credentials/i);
  assert.match(getProviderErrorMessage(404), /model is currently unavailable/i);
  assert.match(getProviderErrorMessage(400), /rejected this request/i);
  assert.match(getProviderErrorMessage(503), /temporarily unavailable/i);
});
