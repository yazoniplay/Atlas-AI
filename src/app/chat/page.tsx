import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { getAccount } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat" };

function ChatLoading() {
  return (
    <main className="flex h-dvh items-center justify-center bg-bg">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" />
        Loading your workspace…
      </div>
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
  const account = await getAccount();
  if (!account) redirect("/login?next=/chat");

  const supabase = await createClient();
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);

  const [{ data: conversations }, { count: usedToday }] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, title, model_id, updated_at")
      .eq("user_id", account.user.id)
      .order("updated_at", { ascending: false })
      .limit(80),
    supabase
      .from("usage_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", account.user.id)
      .gte("created_at", dayStart.toISOString()),
  ]);

  return (
    <ChatWorkspace
      userEmail={account.user.email}
      plan={account.plan}
      initialConversations={conversations ?? []}
      initialUsedToday={usedToday ?? 0}
    />
  );
}
