import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getPlan, type PlanConfig } from "@/config/plans";

export interface SessionUser {
  id: string;
  email: string | null;
}

export interface Account {
  user: SessionUser;
  plan: PlanConfig;
  profile: {
    fullName: string | null;
    avatarUrl: string | null;
    subscriptionStatus: string | null;
    currentPeriodEnd: string | null;
    hasBillingAccount: boolean;
  };
}

/**
 * Data access layer for auth. Every Route Handler resolves the user here,
 * close to the data, instead of trusting anything from the client.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

/** The signed-in user plus their plan, read from the profile row (RLS: own row). */
export async function getAccount(): Promise<Account | null> {
  const user = await getSessionUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("plan, full_name, avatar_url, subscription_status, current_period_end, stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`Failed to load profile: ${error.message}`);

  return {
    user,
    // A missing profile (e.g. trigger not installed yet) falls back to Free.
    plan: getPlan(profile?.plan),
    profile: {
      fullName: profile?.full_name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      subscriptionStatus: profile?.subscription_status ?? null,
      currentPeriodEnd: profile?.current_period_end ?? null,
      hasBillingAccount: Boolean(profile?.stripe_customer_id),
    },
  };
}
