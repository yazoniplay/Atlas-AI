# Atlas AI

Atlas AI is an AI workspace by OpenMinde AI. It uses Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres, Stripe-ready plan configuration, and a server-side multi-provider model gateway.

## Current milestone

The current milestone includes the responsive chat workspace, streaming model replies, Markdown/code rendering, conversation history CRUD, Supabase email/Google auth, per-user data access, server-side model entitlements, context-window enforcement, rolling five-hour token usage, shared token reservations, and provider-aware model routing.

Persistent cross-chat memory, skills, Stripe checkout/webhooks, and app connections are not part of the current chat milestone. Atlas can use the conversation currently open, but does not yet save facts for future chats.

## Requirements

- Node.js 20.9+
- npm
- A Supabase project
- At least one server-side model provider key

## Local setup

1. Install dependencies with \`npm ci\`.
2. Copy \`.env.example\` to \`.env.local\` and add credentials. Do not commit \`.env.local\`.
3. In the Supabase SQL Editor, run these migrations in order:
   - \`supabase/migrations/0001_init.sql\`
   - \`supabase/migrations/0002_chat_access_and_budget.sql\`
   - \`supabase/migrations/0003_five_hour_token_usage.sql\`
   - \`supabase/migrations/0004_research_usage_accounting.sql\`
4. In Supabase Authentication, enable Email and Google providers and configure the OAuth redirect URLs.
5. Add the server-side model keys described below to your local environment and production environment.
6. Start the app with \`npm run dev\` and open \`http://localhost:3000\`.

## Model routing

Atlas exposes four stable product labels. Their preferred model routes are configured in \`src/config/models.ts\`:

| Atlas model | Preferred provider | Default provider model |
| --- | --- | --- |
| Prime | NVIDIA NIM | \`deepseek-ai/deepseek-v4-pro\` |
| Titan | NVIDIA NIM | \`z-ai/glm-5.3\` |
| Zeus | Gemini API | \`gemini-3.5-flash-lite\` |
| Poseidon | NVIDIA NIM | \`nvidia/nemotron-3.5-bolt-e4b\` |

Atlas uses the OpenAI-compatible chat-completions interfaces for Gemini and NVIDIA. Provider selection and API credentials stay server-side. If a preferred provider key is not configured, Atlas uses that Atlas model's legacy Groq route when \`GROQ_API_KEY\` is available. A configured preferred provider is used directly; Atlas does not silently hide authentication or provider errors by switching after a failed request.

### Environment variables

- \`GEMINI_API_KEY\`: server-only Gemini API key for Zeus.
- \`NVIDIA_API_KEY\`: server-only NVIDIA API key for Prime, Titan, and Poseidon.
- \`GROQ_API_KEY\`: server-only compatibility fallback for Atlas models and the bounded live-research service.
- \`GEMINI_ZEUS_MODEL\`, \`NVIDIA_PRIME_MODEL\`, \`NVIDIA_TITAN_MODEL\`, \`NVIDIA_POSEIDON_MODEL\`: optional model-ID overrides. Defaults are listed in the table above.
- \`GLOBAL_DAILY_TOKEN_BUDGET\`: shared service-wide token safeguard. Defaults to 5,000,000 tokens; set to 0 to disable the shared ceiling.
- \`NEXT_PUBLIC_APP_URL\`: canonical app URL used for OAuth callbacks.
- Supabase and Stripe variables: see \`.env.example\`.

Never prefix model-provider keys with \`NEXT_PUBLIC_\`, include them in client-side code, or commit them to Git. In Vercel, add them as encrypted server-side environment variables.

Plan capacity is configured in \`src/config/plans.ts\`:

- \`contextTokens\` sets the maximum prompt context, including the system prompt and recent conversation history.
- \`fiveHourTokens\` sets the account's token allowance over a rolling five-hour window.
- The server trims older conversation history to fit the context window and adjusts the response token budget to the remaining context space.
- Each request reserves estimated tokens before it starts and reconciles the reservation with actual usage when streaming finishes.

Provider billing and provider-specific rate limits are separate from Atlas's own five-hour usage allowance. Set provider-side spend limits and monitor usage before exposing a deployment to other users.

## Coding Mode and repository inspection

Coding Mode adds a dedicated engineering instruction set and a larger output budget for substantial builds. Optionally connect a public GitHub repository by entering its main URL in the Coding Mode composer. The repository agent can:

- Map the repository's text-file structure.
- Read selected source, configuration, and documentation files.
- Search a bounded set of source files for symbols, errors, and phrases.
- Use retrieved files as evidence when diagnosing and proposing changes.

Repository inspection is currently read-only. Atlas does not write commits, open pull requests, execute repository code, or run browser previews in this milestone. Private repositories are not supported. The GitHub connection uses unauthenticated public endpoints, has bounded file/tool output, and never accepts arbitrary host URLs.

## Database and security

- Every user table uses Row Level Security.
- Profiles have no user-facing write policy; plan changes are reserved for trusted billing code.
- Conversations are scoped to \`auth.uid()\`. Users can create, rename, and delete only their own rows.
- Messages are readable by their owner and written through the server after authentication and model entitlement checks.
- \`reserve_user_usage\` atomically reserves per-user rolling five-hour token capacity.
- \`reserve_global_tokens\` serializes service-wide token-budget reservations to prevent concurrent requests from overspending the configured shared ceiling. Expired reservations are cleaned on subsequent requests.
- Provider keys and Supabase service credentials are server-only. Browser code receives only the Supabase publishable/anon key.

## Commands

- \`npm run dev\` — local development
- \`npm run lint\` — ESLint
- \`npm test\` — unit tests
- \`npm run typecheck\` — TypeScript checks
- \`npm run build\` — production build

## Branding

Atlas AI · by OpenMinde AI
