import "server-only";

/**
 * Server-side environment access. Read lazily so missing values fail only the
 * request that needs them, with a precise configuration message.
 */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error("Missing required environment variable: " + name);
  }
  return value;
}

/** Resolve the first configured name, useful for Supabase's legacy/new keys. */
export function requireEnvAny(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  throw new Error("Missing required environment variable. Set one of: " + names.join(", "));
}

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

export function appUrl(): string {
  const configured = optionalEnv("NEXT_PUBLIC_APP_URL");
  if (configured) return configured.replace(/\/$/, "");
  const deployment = optionalEnv("VERCEL_URL");
  if (deployment) return "https://" + deployment.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return "http://localhost:3000";
}
