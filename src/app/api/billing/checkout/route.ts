import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isActiveStatus, priceIdForPlan, stripe } from "@/lib/stripe";
import { appUrl } from "@/lib/env";
import { PLAN_IDS } from "@/config/plans";

const bodySchema = z.object({ planId: z.enum(PLAN_IDS) });

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Starts a Stripe Checkout session for a paid plan and returns its URL.
 * Users who already have an active subscription are sent to the billing
 * portal instead, so they change plans there rather than paying twice.
 */
export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to choose a plan.", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Choose a valid plan.", 400);
  const { planId } = parsed.data;

  const priceId = priceIdForPlan(planId);
  if (!priceId) {
    return jsonError("This plan isn't available for online checkout yet.", 400);
  }

  try {
    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("stripe_customer_id, subscription_status")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const base = appUrl();
    let customerId = profile?.stripe_customer_id as string | null | undefined;

    if (customerId && isActiveStatus(profile?.subscription_status)) {
      const portal = await stripe().billingPortal.sessions.create({
        customer: customerId,
        return_url: `${base}/chat`,
      });
      return NextResponse.json({ url: portal.url, destination: "portal" });
    }

    if (!customerId) {
      // The idempotency key stops double-clicks from creating two customers.
      const customer = await stripe().customers.create(
        {
          email: user.email ?? undefined,
          metadata: { supabase_user_id: user.id },
        },
        { idempotencyKey: `atlas-customer-${user.id}` },
      );
      customerId = customer.id;
      const { error: saveError } = await admin
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
      if (saveError) throw saveError;
    }

    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      metadata: { supabase_user_id: user.id, plan_id: planId },
      subscription_data: { metadata: { supabase_user_id: user.id } },
      allow_promotion_codes: true,
      success_url: `${base}/chat?checkout=success`,
      cancel_url: `${base}/pricing?checkout=canceled`,
    });

    if (!session.url) throw new Error("Stripe returned a session without a URL.");
    return NextResponse.json({ url: session.url, destination: "checkout" });
  } catch (error) {
    console.error("[billing/checkout]", error);
    return jsonError("Couldn't start checkout. Try again in a moment.", 502);
  }
}
