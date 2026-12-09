/**
 * Plan configuration: models, limits, features and (placeholder) prices.
 *
 * This is the single source of truth for what each plan can do. The server
 * enforces everything here; the UI only reflects it.
 *
 * Prices are display values. The amount actually charged comes from the
 * Stripe Price whose ID is in the env var named by `stripePriceEnv`.
 */

import type { ModelId } from "./models";

export const PLAN_IDS = ["free", "core", "insight", "data", "enterprise"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface PlanLimits {
  /** Messages per UTC day across all models. */
  dailyMessages: number;
  /** Optional tighter per-model daily caps, e.g. "Prime (limited)". */
  modelDailyMessages: Partial<Record<ModelId, number>>;
  /** Burst protection: requests per rolling minute. */
  requestsPerMinute: number;
  /** Max characters in a single user message. */
  maxInputChars: number;
}

export interface PlanFeatures {
  memory: boolean;
  customPersonality: boolean;
  skills: boolean;
  appConnections: boolean;
  teamAccounts: boolean;
  adminControls: boolean;
}

export interface PlanConfig {
  id: PlanId;
  name: string;
  /** Short positioning line for the pricing card. */
  summary: string;
  /** Placeholder monthly price in USD; null means "contact sales". */
  monthlyPriceUsd: number | null;
  /** Env var holding the Stripe Price ID. Null for free / contact-sales plans. */
  stripePriceEnv: string | null;
  models: ModelId[];
  limits: PlanLimits;
  features: PlanFeatures;
  /** Bullet points for the pricing page. */
  highlights: string[];
}

const NO_FEATURES: PlanFeatures = {
  memory: false,
  customPersonality: true,
  skills: false,
  appConnections: false,
  teamAccounts: false,
  adminControls: false,
};

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    summary: "Try Atlas with our free models.",
    monthlyPriceUsd: 0,
    stripePriceEnv: null,
    models: ["zeus", "poseidon"],
    limits: {
      dailyMessages: 25,
      modelDailyMessages: {},
      requestsPerMinute: 6,
      maxInputChars: 8_000,
    },
    features: NO_FEATURES,
    highlights: ["Zeus and Poseidon", "25 messages a day", "Chat history across devices"],
  },
  core: {
    id: "core",
    name: "Atlas AI-Core",
    summary: "More room and a stronger model.",
    monthlyPriceUsd: 12,
    stripePriceEnv: "STRIPE_PRICE_CORE",
    models: ["titan", "zeus", "poseidon"],
    limits: {
      dailyMessages: 300,
      modelDailyMessages: {},
      requestsPerMinute: 20,
      maxInputChars: 32_000,
    },
    features: NO_FEATURES,
    highlights: ["Adds Titan", "300 messages a day", "Longer messages"],
  },
  insight: {
    id: "insight",
    name: "Atlas Insight",
    summary: "The flagship model, and Atlas that remembers.",
    monthlyPriceUsd: 24,
    stripePriceEnv: "STRIPE_PRICE_INSIGHT",
    models: ["prime", "titan", "zeus", "poseidon"],
    limits: {
      dailyMessages: 500,
      modelDailyMessages: { prime: 40 },
      requestsPerMinute: 30,
      maxInputChars: 64_000,
    },
    features: { ...NO_FEATURES, memory: true },
    highlights: ["Adds Prime (40 a day)", "500 messages a day", "Memory across chats"],
  },
  data: {
    id: "data",
    name: "Atlas Data",
    summary: "For heavy daily use and connected work.",
    monthlyPriceUsd: 49,
    stripePriceEnv: "STRIPE_PRICE_DATA",
    models: ["prime", "titan", "zeus", "poseidon"],
    limits: {
      dailyMessages: 1_500,
      modelDailyMessages: { prime: 300 },
      requestsPerMinute: 45,
      maxInputChars: 120_000,
    },
    features: { ...NO_FEATURES, memory: true, skills: true, appConnections: true },
    highlights: [
      "Prime with 300 a day",
      "1,500 messages a day",
      "Memory, skills and app connections",
    ],
  },
  enterprise: {
    id: "enterprise",
    name: "Atlas Enterprise",
    summary: "Atlas for your whole team.",
    monthlyPriceUsd: null,
    stripePriceEnv: "STRIPE_PRICE_ENTERPRISE",
    models: ["prime", "titan", "zeus", "poseidon"],
    limits: {
      dailyMessages: 5_000,
      modelDailyMessages: { prime: 1_500 },
      requestsPerMinute: 60,
      maxInputChars: 200_000,
    },
    features: {
      memory: true,
      customPersonality: true,
      skills: true,
      appConnections: true,
      teamAccounts: true,
      adminControls: true,
    },
    highlights: [
      "Everything in Atlas Data",
      "Highest limits",
      "Team accounts and admin controls",
    ],
  },
};

/** Cheapest to best. */
export const PLAN_ORDER: PlanId[] = ["free", "core", "insight", "data", "enterprise"];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

export function getPlan(planId: string | null | undefined): PlanConfig {
  return isPlanId(planId) ? PLANS[planId] : PLANS.free;
}

export function planAllowsModel(planId: PlanId, modelId: ModelId): boolean {
  return PLANS[planId].models.includes(modelId);
}

/** The cheapest plan that unlocks a model, used by the upgrade prompt. */
export function cheapestPlanFor(modelId: ModelId): PlanConfig {
  const id = PLAN_ORDER.find((p) => PLANS[p].models.includes(modelId)) ?? "enterprise";
  return PLANS[id];
}

/** Plans that can be bought through self-serve Stripe checkout. */
export function isCheckoutPlan(planId: PlanId): boolean {
  const plan = PLANS[planId];
  return plan.stripePriceEnv !== null && plan.monthlyPriceUsd !== null;
}
