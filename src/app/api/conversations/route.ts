import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to view your conversations." }, { status: 401 });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select("id, title, model_id, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(80);
  if (error) return NextResponse.json({ error: "Couldn't load conversations." }, { status: 500 });
  return NextResponse.json({ conversations: data ?? [] });
}
