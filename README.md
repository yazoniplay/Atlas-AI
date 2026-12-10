# Atlas AI

Atlas AI is an AI workspace by OpenMinde AI. It uses Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres, Stripe-ready plan configuration, and a server-side model gateway.

## Current milestone

The current milestone includes the responsive chat workspace, streaming model replies, Markdown/code rendering, conversation history CRUD, Supabase email/Google auth, per-user data access, server-side model entitlements, context-window enforcement, rolling five-hour token usage, and a shared token reservation safeguard.

Persistent cross-chat memory, skills, Stripe checkout/webhooks, and app connections are not part of the current chat milestone. Atlas can use the conversation currently open, but does not yet save facts for future chats.

## Requirements

- Node.js 20.9+
- npm
- A Supabase project
- The server-side model API credential shown in .env.example

## Local setup

1. Install dependencies with npm ci.
2. Copy .env.example to .env.local and add your credentials. Do not commit .env.local.
3. In the Supabase SQL Editor, run these migrations in order:
   - supabase/migrations/0001_init.sql
   - supabase/migrations/0002_chat_access_and_budget.sql
   - supabase/migrations/0003_five_hour_token_usage.sql
   - supabase/migrations/0004_research_usage_accounting.sql
4. In Supabase Authentication:
   - Enable Email provider.
   - Enable Google provider and enter the Google OAuth client credentials.
   - Add http://localhost:3000/auth/callback to the allowed redirect URLs.
   - For production, add https://YOUR_DOMAIN/auth/callback.
5. Configure the server-side model API credential from .env.example in your production environment. Keep it server-only; never prefix it with NEXT_PUBLIC_.
6. Start the app with npm run dev and open http://localhost:3000.

## Environment variables

See .env.example for the full list.

- NEXT_PUBLIC_SUPABASE_URL: Supabase project URL.
- NEXT_PUBLIC_SUPABASE_ANON_KEY: Supabase publishable/anon key. This is safe for browser use when RLS is enabled.
- SUPABASE_SERVICE_ROLE_KEY: server-only key for trusted writes and usage reservation functions. Never expose it to the browser.
- Model API credential: server-only credential for model requests.
- GLOBAL_DAILY_TOKEN_BUDGET: shared service-wide token safeguard. Defaults to 5,000,000 tokens; set to 0 to disable the shared ceiling.
- NEXT_PUBLIC_APP_URL: canonical app URL used for OAuth callbacks.

## Atlas models and plan capacity

Atlas exposes four model choices: Prime, Titan, Zeus, and Poseidon. The selected Atlas label is what the chat experience displays. Model routing configuration stays in server-side code.

Plan capacity is configured in src/config/plans.ts:

- contextTokens sets the maximum prompt context, including the system prompt and recent conversation history.
- fiveHourTokens sets the account's token allowance over a rolling five-hour window.
- The server trims older conversation history to fit the context window and adjusts the response token budget to the remaining context space.
- Each request reserves estimated tokens before it starts and reconciles the reservation with actual usage when streaming finishes.

There are no daily or per-model message-count quotas. Usage is measured in tokens, not message count. Older usage events naturally leave the five-hour window as they pass the five-hour mark.

## Coding Mode and repository inspection

Coding Mode adds a dedicated engineering instruction set. Optionally connect a public GitHub repository by entering its main URL in the Coding Mode composer. The repository agent can:

- Map the repository's text-file structure.
- Read selected source, configuration, and documentation files.
- Search a bounded set of source files for symbols, errors, and phrases.
- Use retrieved files as evidence when diagnosing and proposing changes.

Repository inspection is read-only. Atlas does not write commits, open pull requests, or modify repositories in this milestone. Private repositories are not supported. The GitHub connection uses unauthenticated public endpoints, has bounded file/tool output, and never accepts arbitrary host URLs.

## Database and security

- Every user table uses Row Level Security.
- Profiles have no user-facing write policy; plan changes are reserved for trusted billing code.
- Conversations are scoped to auth.uid(). Users can create, rename, and delete only their own rows.
- Messages are readable by their owner and written through the server after authentication and model entitlement checks.
- reserve_user_usage atomically reserves per-user rolling five-hour token capacity.
- reserve_global_tokens serializes service-wide token-budget reservations to prevent concurrent requests from overspending the configured shared ceiling. Expired reservations are cleaned on subsequent requests.
- API keys are server-only. Browser code receives only the Supabase publishable/anon key.

## Commands

- npm run dev — local development
- npm run lint — ESLint
- npm run typecheck — TypeScript checks
- npm run build — production build

## Branding

Atlas AI · by OpenMinde AI
