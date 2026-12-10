import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { appUrl } from "@/lib/env";

/** Opens the Stripe billing portal: change plan, update card, cancel, invoices. */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage billing." }, { status: 401 });

  try {
    const { data: profile, error } = await createAdminClient()
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw error;

    const customerId = profile?.stripe_customer_id as string | null | undefined;
    if (!customerId) {
      return NextResponse.json({ error: "You don't have a paid plan yet." }, { status: 400 });
    }

    const portal = await stripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appUrl()}/chat`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    console.error("[billing/portal]", error);
    return NextResponse.json({ error: "Couldn't open billing. Try again in a moment." }, { status: 502 });
  }
}
