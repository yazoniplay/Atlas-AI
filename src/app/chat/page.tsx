import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { getAccount } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

export default async function ChatPage() {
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
