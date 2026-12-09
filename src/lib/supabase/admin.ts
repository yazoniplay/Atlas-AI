import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnvAny } from "@/lib/env";

let adminClient: SupabaseClient | null = null;

/**
 * Privileged Supabase client. Never import this into browser code.
 * The newer Supabase secret key is accepted alongside the legacy service key.
 */
export function createAdminClient(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(
      requireEnvAny("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"),
      requireEnvAny("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return adminClient;
}
