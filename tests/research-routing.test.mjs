import test from "node:test";
import assert from "node:assert/strict";
import { shouldSearchWeb } from "../src/lib/research-routing.mjs";

test("does not research ordinary reasoning prompts", () => {
  assert.equal(shouldSearchWeb("A city wants to reduce traffic. Analyze economic, environmental and social consequences.", "general"), false);
  assert.equal(shouldSearchWeb("A company makes 12 products per hour. Calculate its weekly output.", "general"), false);
  assert.equal(shouldSearchWeb("Explain how HTTPS works in three sentences.", "general"), false);
});

test("researches historical timelines and factual attribution questions", () => {
  assert.equal(shouldSearchWeb("Explain the history of the internet in great detail.", "general"), true);
  assert.equal(shouldSearchWeb("Give me a timeline of the development of TCP/IP.", "general"), true);
  assert.equal(shouldSearchWeb("Who invented packet switching?", "general"), true);
  assert.equal(shouldSearchWeb("Explain what a network packet is.", "general"), false);
});
test("researches explicit web research and source requests", () => {
  assert.equal(shouldSearchWeb("Research the latest developments in AI.", "general"), true);
  assert.equal(shouldSearchWeb("Find at least three credible sources and cite every important claim.", "general"), true);
  assert.equal(shouldSearchWeb("Fact-check whether this claim is accurate.", "general"), true);
});

test("researches clearly time-sensitive questions", () => {
  assert.equal(shouldSearchWeb("What is the latest stable Next.js version?", "general"), true);
  assert.equal(shouldSearchWeb("What happened in AI this week?", "general"), true);
  assert.equal(shouldSearchWeb("What is the current price of this product?", "general"), true);
});

test("researches technical documentation requests in Coding Mode", () => {
  assert.equal(shouldSearchWeb("Find the official API reference for this SDK.", "coding"), true);
  assert.equal(shouldSearchWeb("Help me debug this TypeScript function.", "coding"), false);
  assert.equal(shouldSearchWeb("Explain what an API is.", "general"), false);
});
