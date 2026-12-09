import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { DEFAULT_SYSTEM_PROMPT, buildModelIdentityPrompt } from "@/config/prompts";
import { MODELS, isModelId } from "@/config/models";
import { cheapestPlanFor, planAllowsModel } from "@/config/plans";
import { getAccount } from "@/lib/auth";
import { getGroqClient } from "@/lib/groq";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

const requestSchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  modelId: z.string(),
  prompt: z.string().trim().min(1).max(200_000),
});

type RpcResult = { status?: string; event_id?: number; used_today?: number; reservation_id?: string };
type DbMessage = { role: "user" | "assistant"; content: string };

function jsonError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

async function releaseReservation(admin: ReturnType<typeof createAdminClient>, reservationId: string | null, userId: string) {
  if (!reservationId) return;
  await admin.rpc("release_global_tokens", { p_user_id: userId, p_reservation_id: reservationId });
}

function getProviderErrorMessage(error: unknown): string {
  if (error instanceof OpenAI.APIError) {
    if (error.status === 401) return "Groq rejected the API key. Check GROQ_API_KEY in the server environment.";
    if (error.status === 402) return "Groq has reached an account usage or billing limit. Check the Groq account limits.";
    if (error.status === 429) return "Groq's current rate limit has been reached. Wait a little and try again.";
    if (error.status >= 500) return "Groq is temporarily unavailable. Try again shortly.";
    if (error.status === 400) return "Groq rejected this request. Check that the selected model and reasoning profile are available.";
  }
  return error instanceof Error ? error.message : "The model request failed. Please try again.";
}

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Please send a model and a non-empty message.", 400);

  const { modelId: rawModelId, prompt, conversationId } = parsed.data;
  if (!isModelId(rawModelId)) return jsonError("That model is not available.", 400);
  const modelId = rawModelId;

  let account;
  try {
    account = await getAccount();
  } catch (error) {
    const detail = error instanceof Error ? error.message : "";
    const missingSchema = detail.includes("public.profiles") || detail.includes("schema cache");
    return jsonError(
      missingSchema
        ? "Atlas database setup is incomplete. Apply the Supabase migrations from the repository README."
        : "Atlas couldn't load your account. Check the Supabase environment variables.",
      503,
      { code: missingSchema ? "DATABASE_NOT_READY" : "ACCOUNT_LOOKUP_FAILED" },
    );
  }
  if (!account) return jsonError("Sign in to use Atlas AI.", 401);

  const model = MODELS[modelId];
  if (!planAllowsModel(account.plan.id, modelId)) {
    const requiredPlan = cheapestPlanFor(modelId);
    return jsonError("This model is locked on your current plan.", 403, {
      code: "MODEL_LOCKED",
      modelId,
      requiredPlan: requiredPlan.id,
      requiredPlanName: requiredPlan.name,
    });
  }
  if (prompt.length > account.plan.limits.maxInputChars) {
    return jsonError("That message is too long for your plan. Shorten it and try again.", 413);
  }

  let groq: OpenAI;
  try {
    groq = getGroqClient();
  } catch {
    return jsonError("Atlas is not configured yet. Add GROQ_API_KEY to the server environment.", 503, {
      code: "GROQ_NOT_CONFIGURED",
    });
  }

  let supabase;
  let admin;
  try {
    supabase = await createClient();
    admin = createAdminClient();
  } catch {
    return jsonError(
      "Atlas database credentials are missing or incomplete. Check the Supabase environment variables in Vercel.",
      503,
      { code: "SUPABASE_NOT_CONFIGURED" },
    );
  }

  let priorMessages: DbMessage[] = [];
  let conversationTitle = prompt.replace(/\\s+/g, " ").trim().slice(0, 64) || "New chat";

  if (conversationId) {
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id, title")
      .eq("id", conversationId)
      .eq("user_id", account.user.id)
      .maybeSingle();
    if (conversationError) return jsonError("Couldn't verify this conversation.", 500);
    if (!conversation) return jsonError("Conversation not found.", 404);
    conversationTitle = conversation.title;

    const { data: history, error: historyError } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .eq("user_id", account.user.id)
      .order("created_at", { ascending: false })
      .limit(40);
    if (historyError) return jsonError("Couldn't load this conversation's history.", 500);
    priorMessages = (history ?? []).reverse() as DbMessage[];
  }

  const modelIdentityPrompt = buildModelIdentityPrompt(model);
  const systemPrompt = DEFAULT_SYSTEM_PROMPT + "\\n\\n" + modelIdentityPrompt;
  const contextText = systemPrompt.length + prompt.length + priorMessages.reduce((total, message) => total + message.content.length, 0);
  const estimatedPromptTokens = Math.max(1, Math.ceil(contextText / 3.2));
  const reservedTokens = estimatedPromptTokens + model.maxOutputTokens;
  const rawBudget = Number(process.env.GLOBAL_DAILY_TOKEN_BUDGET ?? "5000000");
  const dailyBudget = Number.isFinite(rawBudget) && rawBudget > 0 ? Math.floor(rawBudget) : 0;
  let reservationId: string | null = null;

  if (dailyBudget > 0) {
    const { data, error } = await admin.rpc("reserve_global_tokens", {
      p_user_id: account.user.id,
      p_reserved_tokens: reservedTokens,
      p_daily_budget: dailyBudget,
    });
    if (error) return jsonError("Spending safeguard is unavailable. Apply the latest Supabase migration and try again.", 503);
    const result = data as RpcResult | null;
    if (result?.status !== "ok") return jsonError("Atlas has reached its shared daily usage safeguard. Please try again tomorrow.", 503, { code: "GLOBAL_BUDGET_REACHED" });
    reservationId = result?.reservation_id ?? null;
  }

  const modelDailyLimit = account.plan.limits.modelDailyMessages[modelId] ?? null;
  const { data: quotaData, error: quotaError } = await admin.rpc("consume_quota", {
    p_user_id: account.user.id,
    p_model_id: modelId,
    p_daily_limit: account.plan.limits.dailyMessages,
    p_model_daily_limit: modelDailyLimit,
    p_per_minute_limit: account.plan.limits.requestsPerMinute,
  });
  if (quotaError) {
    await releaseReservation(admin, reservationId, account.user.id);
    return jsonError("Usage limits are unavailable. Apply the latest Supabase migration and try again.", 503);
  }
  const quota = quotaData as RpcResult | null;
  if (quota?.status !== "ok") {
    await releaseReservation(admin, reservationId, account.user.id);
    const message = quota?.status === "daily_limit"
      ? "You've reached your daily message limit. Upgrade your plan for more room."
      : quota?.status === "model_limit"
        ? "You've reached this model's daily limit."
        : "You're sending messages too quickly. Wait a moment and try again.";
    return jsonError(message, 429, { code: quota?.status || "RATE_LIMITED", usedToday: quota?.used_today ?? 0 });
  }

  let finalConversationId = conversationId ?? null;
  if (!finalConversationId) {
    const { data: created, error: createError } = await admin
      .from("conversations")
      .insert({ user_id: account.user.id, title: conversationTitle, model_id: modelId })
      .select("id")
      .single();
    if (createError || !created) {
      await releaseReservation(admin, reservationId, account.user.id);
      return jsonError("Couldn't create a new conversation. Check that the latest database migration is applied.", 503);
    }
    finalConversationId = created.id;
  }

  const { error: saveUserError } = await admin.from("messages").insert({
    conversation_id: finalConversationId,
    user_id: account.user.id,
    role: "user",
    content: prompt,
    model_id: modelId,
    status: "complete",
  });
  if (saveUserError) {
    await releaseReservation(admin, reservationId, account.user.id);
    return jsonError("Couldn't save your message. Please try again.", 500);
  }

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...priorMessages.map((message) => ({ role: message.role, content: message.content } as ChatCompletionMessageParam)),
    { role: "user", content: prompt },
  ];

  const encoder = new TextEncoder();
  const usedToday = quota?.used_today ?? 1;
  const responseStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let assistantText = "";
      let promptTokens = estimatedPromptTokens;
      let completionTokens = 0;
      const send = (event: string, payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode("event: " + event + "\\ndata: " + JSON.stringify(payload) + "\\n\\n"));
      };

      send("meta", { conversationId: finalConversationId, title: conversationTitle, usedToday });
      try {
        const stream = await groq.chat.completions.create({
          model: model.groqModel,
          messages,
          max_completion_tokens: model.maxOutputTokens,
          temperature: model.temperature,
          reasoning_effort: model.reasoningEffort,
          stream: true,
          stream_options: { include_usage: true },
        });

        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (typeof content === "string" && content.length > 0) {
            assistantText += content;
            send("delta", { text: content });
          }
          if (chunk.usage) {
            promptTokens = chunk.usage.prompt_tokens || promptTokens;
            completionTokens = chunk.usage.completion_tokens || completionTokens;
          }
        }

        if (assistantText) {
          const { error: saveAssistantError } = await admin.from("messages").insert({
            conversation_id: finalConversationId,
            user_id: account.user.id,
            role: "assistant",
            content: assistantText,
            model_id: modelId,
            status: "complete",
          });
          if (saveAssistantError) throw new Error("Atlas replied, but the reply could not be saved to your history.");
        }

        await admin.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", finalConversationId).eq("user_id", account.user.id);
        await admin.from("usage_events").update({
          prompt_tokens: promptTokens,
          completion_tokens: Math.max(completionTokens, Math.ceil(assistantText.length / 3.2)),
        }).eq("id", quota?.event_id).eq("user_id", account.user.id);

        send("done", { usedToday, promptTokens, completionTokens });
      } catch (caught) {
        const message = getProviderErrorMessage(caught);
        if (assistantText) {
          await admin.from("messages").insert({
            conversation_id: finalConversationId,
            user_id: account.user.id,
            role: "assistant",
            content: assistantText,
            model_id: modelId,
            status: "error",
          });
        }
        await admin.from("usage_events").update({
          prompt_tokens: promptTokens,
          completion_tokens: Math.ceil(assistantText.length / 3.2),
        }).eq("id", quota?.event_id).eq("user_id", account.user.id);

        send("error", { message: message.slice(0, 240) });
      } finally {
        await releaseReservation(admin, reservationId, account.user.id);
        controller.close();
      }
    },
  });

  return new Response(responseStream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
