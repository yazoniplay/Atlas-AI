import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Database, RefreshCw } from "lucide-react";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { Wordmark } from "@/components/brand";
import { getAccount } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat" };

function ChatLoading() {
  return (
    <main className="flex h-dvh items-center justify-center bg-bg">
      <div className="flex items-center gap-3 text-[12px] text-muted">
        <span className="size-4 animate-spin rounded-full border-2 border-line border-t-accent" />
        Opening your workspace
      </div>
    </main>
  );
}

function SetupRequired({ database = false }: { database?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col bg-bg">
      <header className="mx-auto flex h-[68px] w-full max-w-[1160px] items-center border-b border-line px-5 sm:px-8">
        <Wordmark />
      </header>
      <section className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-6 py-16">
        <span className="grid size-10 place-items-center rounded-lg border border-line bg-surface text-accent">
          <Database className="size-4.5" />
        </span>
        <p className="mt-7 text-[10px] font-semibold uppercase tracking-[.16em] text-accent">Workspace setup</p>
        <h1 className="mt-3 max-w-[620px] text-[34px] font-semibold leading-tight tracking-[-.045em] sm:text-[42px]">
          Atlas is connected, but the workspace isn&apos;t ready yet.
        </h1>
        <p className="mt-4 max-w-[560px] text-[13px] leading-7 text-muted">
          {database
            ? "The Supabase database is missing the Atlas schema. The app cannot load your profile or conversation history until the migrations are applied."
            : "Atlas couldn't load the account workspace. Check the Supabase configuration and database setup, then reload this page."}
        </p>
        <div className="mt-8 rounded-lg border border-line bg-surface p-4">
          <p className="text-[11px] font-semibold">Required setup</p>
          <ol className="mt-3 space-y-2 text-[12px] leading-6 text-muted">
            <li>1. Open the Supabase SQL Editor for the project connected to Atlas.</li>
            <li>2. Run <code className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[11px]">0001_init.sql</code>, <code className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[11px]">0002_chat_access_and_budget.sql</code>, then <code className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[11px]">0003_five_hour_token_usage.sql</code>.</li>
            <li>3. Confirm the server-side model connection is configured in the Vercel production environment.</li>
          </ol>
          <Link
            href="https://github.com/yazoniplay/Atlas-AI/blob/main/README.md"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-[11px] font-medium text-accent hover:underline"
          >
            Read the setup instructions <ArrowUpRight className="size-3.5" />
          </Link>
          <Link
            href="https://supabase.com/dashboard/project/jfpqfwmhkjgbgxhwqjzn/sql/new"
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center gap-2 text-[11px] font-medium text-accent hover:underline"
          >
            Open the Atlas database SQL editor <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/chat"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-[11px] font-semibold text-accent-fg transition hover:brightness-110"
          >
            <RefreshCw className="size-3.5" /> Try again
          </Link>
          <Link href="/" className="text-[11px] text-muted hover:text-fg">Back to home</Link>
        </div>
      </section>
      <footer className="border-t border-line px-5 py-5 text-center text-[10px] text-subtle">Atlas AI · by OpenMinde AI</footer>
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatLoading />}>
      <AuthenticatedChatPage />
    </Suspense>
  );
}

async function AuthenticatedChatPage() {
  // Auth SDKs read the current time while restoring the cookie session. Make
  // this route explicitly request-time rendered under Next Cache Components.
  await connection();

  let account: Awaited<ReturnType<typeof getAccount>> = null;
  let accountLoadError: string | null = null;
  try {
    account = await getAccount();
  } catch (error) {
    accountLoadError = error instanceof Error ? error.message : "Account lookup failed";
  }

  if (accountLoadError) {
    const missingSchema =
      accountLoadError.includes("public.profiles") ||
      accountLoadError.includes("schema cache");
    return <SetupRequired database={missingSchema} />;
  }

  if (!account) redirect("/login?next=/chat");

  let conversations: Array<{
    id: string;
    title: string;
    model_id: string;
    updated_at: string;
  }> = [];
  let usageTokens = 0;
  let workspaceUnavailable = false;

  try {
    const supabase = await createClient();
    const now = new Date();
    const fiveHoursAgo = new Date(now.getTime() - 5 * 60 * 60 * 1000);

    const [
      { data: conversationRows, error: conversationsError },
      { data: usageRows, error: usageError },
    ] = await Promise.all([
      supabase
        .from("conversations")
        .select("id, title, model_id, updated_at")
        .eq("user_id", account.user.id)
        .order("updated_at", { ascending: false })
        .limit(80),
      supabase
        .from("usage_events")
        .select("prompt_tokens, completion_tokens, reservation_expires_at")
        .eq("user_id", account.user.id)
        .gte("created_at", fiveHoursAgo.toISOString())
        .or("reservation_expires_at.is.null,reservation_expires_at.gt." + now.toISOString()),
    ]);

    if (conversationsError || usageError) {
      workspaceUnavailable = true;
    } else {
      conversations = conversationRows ?? [];
      usageTokens = (usageRows ?? []).reduce(
        (total, row) => total + (row.prompt_tokens ?? 0) + (row.completion_tokens ?? 0),
        0,
      );
    }
  } catch {
    workspaceUnavailable = true;
  }

  if (workspaceUnavailable) return <SetupRequired database />;

  return (
    <ChatWorkspace
      userEmail={account.user.email}
      plan={account.plan}
      initialConversations={conversations}
      initialUsageTokens={usageTokens}
    />
  );
}
