import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireEnvAny } from "@/lib/env";

/**
 * Session-aware Supabase client. Uses publishable keys in the browser-safe
 * position; only this server module reads the key from the server environment.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    requireEnvAny("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"),
    requireEnvAny(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_ANON_KEY",
    ),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components cannot write cookies; proxy refreshes sessions.
          }
        },
      },
    },
  );
}
