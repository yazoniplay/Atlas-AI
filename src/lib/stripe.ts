import "server-only";
import Stripe from "stripe";
import { requireEnv, optionalEnv } from "@/lib/env";
import { PLAN_ORDER, PLANS, isCheckoutPlan, type PlanId } from "@/config/plans";

let client: Stripe | null = null;

/** Stripe client. Server only; the secret key never reaches the browser. */
export function stripe(): Stripe {
  if (!client) {
    client = new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
      appInfo: { name: "Atlas AI" },
      maxNetworkRetries: 2,
    });
  }
  return client;
}

/** Stripe Price ID configured for a plan, or null if checkout isn't set up for it. */
export function priceIdForPlan(planId: PlanId): string | null {
  const envName = PLANS[planId].stripePriceEnv;
  if (!envName || !isCheckoutPlan(planId)) return null;
  return optionalEnv(envName) ?? null;
}

/** Reverse lookup used by the webhook: which plan does this Price belong to? */
export function planForPriceId(priceId: string): PlanId | null {
  for (const planId of PLAN_ORDER) {
    const envName = PLANS[planId].stripePriceEnv;
    if (envName && optionalEnv(envName) === priceId) return planId;
  }
  return null;
}

/**
 * Subscription statuses that keep paid access. `past_due` keeps access while
 * Stripe retries the card; `unpaid`, `canceled`, `incomplete` and
 * `incomplete_expired` drop the user back to Free.
 */
const ACTIVE_STATUSES = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

export interface SubscriptionPlanState {
  plan: PlanId;
  status: Stripe.Subscription.Status;
  subscriptionId: string;
  customerId: string;
  currentPeriodEnd: string | null;
}

/** Derives the plan a subscription grants, from Stripe's current state. */
export function planStateFromSubscription(subscription: Stripe.Subscription): SubscriptionPlanState {
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  let plan: PlanId = "free";
  let periodEnd: number | null = null;

  if (ACTIVE_STATUSES.has(subscription.status)) {
    // Pick the best plan among the subscription's items (normally exactly one).
    let bestIndex = 0;
    for (const item of subscription.items.data) {
      const itemPlan = planForPriceId(item.price.id);
      if (itemPlan && PLAN_ORDER.indexOf(itemPlan) > bestIndex) {
        bestIndex = PLAN_ORDER.indexOf(itemPlan);
        plan = itemPlan;
        periodEnd = item.current_period_end;
      }
    }
  }

  return {
    plan,
    status: subscription.status,
    subscriptionId: subscription.id,
    customerId,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
  };
}

export function isActiveStatus(status: string | null | undefined): boolean {
  return Boolean(status) && ACTIVE_STATUSES.has(status as Stripe.Subscription.Status);
}
