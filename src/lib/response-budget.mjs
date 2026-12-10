const OUTPUT_CAPS = {
  general: { low: 2_048, medium: 3_072, high: 4_096, max: 6_144 },
  coding: { low: 3_072, medium: 4_096, high: 6_144, max: 7_168 },
};

const detailedIntent = /\\b(?:in great detail|in detail|detailed|comprehensive|thorough|exhaustive|in[- ]depth|step[- ]by[- ]step|end[- ]to[- ]end|complete guide|full guide|full implementation|complete implementation|deep dive|cover (?:the )?whole|all aspects)\\b/i;
const substantialBuildIntent = /\\b(?:build|create|make|develop|implement|design|generate)\\b[\\s\\S]{0,100}\\b(?:game|app|application|website|web ?site|dashboard|editor|simulator|simulation|tool|platform|experience|interactive|playable)\\b/i;
const constrainedIntent = /\\b(?:exactly\\s+\\d+\\s+(?:sentences?|words?|paragraphs?|bullets?|items?)|no more than\\s+\\d+\\s+(?:words?|sentences?|paragraphs?)|at most\\s+\\d+\\s+(?:words?|sentences?)|one[- ]sentence|one paragraph|briefly|in a few words|short answer|concise(?:ly)?)\\b/i;

export function getOutputTokenBudget({
  prompt,
  mode = "general",
  reasoningEffort = "medium",
  modelMaxOutputTokens,
  availableContextTokens,
  webSearchReserve = 0,
}) {
  const safeMode = mode === "coding" ? "coding" : "general";
  const safeEffort = Object.hasOwn(OUTPUT_CAPS[safeMode], reasoningEffort) ? reasoningEffort : "medium";
  const standardCap = OUTPUT_CAPS[safeMode][safeEffort];
  const wantsDetail = typeof prompt === "string"
    && detailedIntent.test(prompt)
    && !constrainedIntent.test(prompt);
  const wantsSubstantialBuild = safeMode === "coding"
    && typeof prompt === "string"
    && substantialBuildIntent.test(prompt)
    && !constrainedIntent.test(prompt);
  const detailedCap = safeMode === "coding" ? 8_192 : 7_168;
  const desiredCap = wantsDetail || wantsSubstantialBuild ? Math.max(standardCap, detailedCap) : standardCap;
  const available = Math.max(0, Math.floor(availableContextTokens - webSearchReserve));
  const modelCap = Math.max(0, Math.floor(modelMaxOutputTokens));
  return Math.max(0, Math.min(desiredCap, available, modelCap));
}
