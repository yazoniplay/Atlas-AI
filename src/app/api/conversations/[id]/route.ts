import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };
const titleSchema = z.object({ title: z.string().trim().min(1).max(200) });

export async function GET(_request: Request, { params }: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to open this conversation." }, { status: 401 });
  const { id } = await params;
  const supabase = await createClient();
  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id, title, model_id, updated_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (conversationError) return NextResponse.json({ error: "Couldn't load this conversation." }, { status: 500 });
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  const { data: messages, error: messagesError } = await supabase
    .from("messages")
    .select("id, role, content, model_id, created_at")
    .eq("conversation_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(200);
  if (messagesError) return NextResponse.json({ error: "Couldn't load messages." }, { status: 500 });
  return NextResponse.json({ conversation, messages: messages ?? [] });
}

export async function PATCH(request: Request, { params }: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to rename conversations." }, { status: 401 });
  const parsed = titleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a title between 1 and 200 characters." }, { status: 400 });
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .update({ title: parsed.data.title })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, title")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Couldn't rename this conversation." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  return NextResponse.json({ conversation: data });
}

export async function DELETE(_request: Request, { params }: Context) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to delete conversations." }, { status: 401 });
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Couldn't delete this conversation." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
