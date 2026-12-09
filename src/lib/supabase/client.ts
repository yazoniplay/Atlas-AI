"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Browser Supabase client. Used for sign-in/sign-up and sign-out only. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
