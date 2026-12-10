const explicitResearchIntent = /\b(?:research|investigate|search(?: the)? web|browse(?: the)? web|look up|find sources?|find official documentation|fact[- ]?check|verify (?:whether|if|this|that)|check (?:the )?(?:latest|current)|what happened (?:today|this week|recently))\b/i;
const sourceRequestIntent = /\b(?:provide|include|give me|find|cite)\b.{0,48}\b(?:sources?|citations?|references?)\b/i;
const changingInformationIntent = /\b(?:latest|newest|recent|today|tonight|this week|this month|this year|right now|as of now|as of 20\d{2}|currently|release notes|changelog|breaking changes|weather|exchange rate|stock price|current (?:version|price|status|news|events?|law|policy|regulation|guidance|release))\b/i;
const codingDocumentationIntent = /\b(?:documentation|docs|api reference|sdk reference|version compatibility|package version|dependency version|security advisory|cve|deprecated|deprecation|breaking change|migration guide|release notes)\b/i;
const historicalFactualIntent = /\b(?:history of|historical (?:overview|timeline|background)|timeline of|chronology of|origins? of|who (?:invented|created|founded|discovered)|major milestones in|key (?:figures|people) in)\b/i;

export function shouldSearchWeb(prompt, mode) {
  if (typeof prompt !== "string" || !prompt.trim()) return false;
  return explicitResearchIntent.test(prompt)
    || sourceRequestIntent.test(prompt)
    || changingInformationIntent.test(prompt)
    || historicalFactualIntent.test(prompt)
    || (mode === "coding" && codingDocumentationIntent.test(prompt));
}
