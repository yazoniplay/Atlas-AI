import test from "node:test";
import assert from "node:assert/strict";
import { getOutputTokenBudget } from "../src/lib/response-budget.mjs";

const base = {
  modelMaxOutputTokens: 8_192,
  availableContextTokens: 7_000,
};

test("uses a balanced default output budget for ordinary prompts", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Explain artificial intelligence.",
    reasoningEffort: "medium",
  }), 3_072);
});

test("raises the output budget for explicit long-form requests even in Low mode", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Explain the history of the internet in great detail.",
    reasoningEffort: "low",
  }), 7_000);
});

test("recognizes comprehensive guides as long-form requests", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Generate a comprehensive guide to building a full-stack application.",
    reasoningEffort: "low",
  }), 7_000);
});

test("allocates a larger ceiling to long coding implementations", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    availableContextTokens: 8_000,
    prompt: "Provide a complete implementation with a thorough test suite.",
    mode: "coding",
    reasoningEffort: "low",
  }), 7_168);
});

test("preserves explicit concise and exact-length constraints", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Explain AI in exactly three sentences.",
    reasoningEffort: "low",
  }), 2_048);
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Briefly explain HTTP.",
    reasoningEffort: "low",
  }), 2_048);
});

test("never exceeds the model output limit or available context", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Write a comprehensive guide.",
    reasoningEffort: "max",
    modelMaxOutputTokens: 4_000,
  }), 4_000);
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Write a comprehensive guide.",
    reasoningEffort: "max",
    availableContextTokens: 3_000,
  }), 3_000);
});

test("reserves context for research evidence", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Write a comprehensive guide.",
    reasoningEffort: "low",
    webSearchReserve: 2_000,
  }), 5_000);
});

test("caps output to the remaining context", () => {
  assert.equal(getOutputTokenBudget({
    ...base,
    prompt: "Explain AI.",
    availableContextTokens: 40,
  }), 40);
});
