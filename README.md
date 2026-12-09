# Atlas AI

Atlas AI is an AI chat workspace by OpenMinde AI. It uses Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres, Stripe-ready plan configuration, and Groq as its single model API.

## Current milestone

Milestones 1 and 2 are implemented: responsive chat UI, streaming model replies, Markdown/code rendering, conversation history CRUD, Supabase email/Google auth, per-user data access, server-side model entitlement checks, atomic daily/per-minute quota enforcement, and a global daily token reservation safeguard.

Memory, personality settings, skills, Stripe checkout/webhooks, and app connections are intentionally later milestones.

## Requirements

- Node.js 20.9+
- npm
- A Supabase project
- A Groq API key

## Local setup

1. Install dependencies with npm ci.
2. Copy .env.example to .env.local and add your credentials. Do not commit .env.local.
3. In the Supabase SQL Editor, run these migrations in order:
   - supabase/migrations/0001_init.sql
   - supabase/migrations/0002_chat_access_and_budget.sql
4. In Supabase Authentication:
   - Enable Email provider.
   - Enable Google provider and enter the Google OAuth client credentials.
   - Add http://localhost:3000/auth/callback to the allowed redirect URLs.
   - For production, add https://YOUR_DOMAIN/auth/callback.
5. Create a Groq API key and add it as GROQ_API_KEY. The key is read only by server code. Never prefix it with NEXT_PUBLIC_.
6. Start the app with npm run dev and open http://localhost:3000.

## Environment variables

See .env.example for the full list.

- NEXT_PUBLIC_SUPABASE_URL: Supabase project URL.
- NEXT_PUBLIC_SUPABASE_ANON_KEY: Supabase publishable/anon key. This is safe for browser use when RLS is enabled.
- SUPABASE_SERVICE_ROLE_KEY: server-only key for trusted writes and quota functions. Never expose it to the browser.
- GROQ_API_KEY: server-only key for Groq model requests.
- GLOBAL_DAILY_TOKEN_BUDGET: shared daily token ceiling. Defaults to 5,000,000 tokens; set to 0 to disable the shared ceiling.
- NEXT_PUBLIC_APP_URL: canonical app URL used for OAuth callbacks.

Groq's OpenAI-compatible endpoint is configured at https://api.groq.com/openai/v1. The Atlas server uses the OpenAI SDK pointed at this endpoint; no provider key is sent to the browser.

Stripe variables are included as placeholders for the billing milestone. Checkout and webhook handlers are not part of this milestone.

## Model configuration

Edit src/config/models.ts to map Atlas display names to the Groq model IDs. The production lineup currently uses GPT-OSS 120B (Prime), Llama 3.3 70B (Titan), GPT-OSS 20B (Zeus), and Llama 3.1 8B Instant (Poseidon).

Edit src/config/plans.ts to change plan model access, message limits, rate limits, prices, and feature flags. The UI displays those settings, but src/app/api/chat/route.ts enforces access again on the server.

## Database and security

- Every user table uses Row Level Security.
- Profiles have no user-facing write policy; plan changes are reserved for trusted billing code.
- Conversations are scoped to auth.uid(). Users can create, rename, and delete only their own rows.
- Messages are readable by their owner and written through the server after authentication, model entitlement, rate-limit, and quota checks.
- consume_quota atomically enforces per-user daily, per-model, and per-minute limits.
- reserve_global_tokens serializes global token-budget reservations to prevent concurrent requests from overspending the configured daily ceiling. Expired reservations are cleaned on subsequent requests.
- API keys are server-only. Browser code receives only the Supabase publishable/anon key.

## Commands

- npm run dev — local development
- npm run lint — ESLint
- npm run build — production build

## Branding

Atlas AI · by OpenMinde AI
