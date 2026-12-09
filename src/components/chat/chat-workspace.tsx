"use client";

import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  ArrowUp, Check, ChevronDown, Copy, Ellipsis, LockKeyhole, LogOut,
  Menu, MessageSquare, Moon, PanelLeftClose, Pencil, Plus, Sparkles,
  Sun, Trash2, X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { LogoMark, Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { MODELS, MODEL_ORDER, type ModelId } from "@/config/models";
import type { PlanConfig } from "@/config/plans";

type Conversation = { id: string; title: string; model_id: string; updated_at: string };
type ChatMessage = { id: string; role: "user" | "assistant"; content: string; model_id?: string | null; created_at?: string };
type Props = {
  userEmail: string | null;
  plan: PlanConfig;
  initialConversations: Conversation[];
  initialUsedToday: number;
};

function CodeSnippet({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="group relative my-4 overflow-hidden rounded-xl border border-line bg-[#0d0e0e]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-[10px] text-white/55">
        <span>{language || "CODE"}</span>
        <button type="button" onClick={copyCode} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" aria-label="Copy code">
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[12px] leading-6 text-[#e2e4df]"><code className="font-mono">{code}</code></pre>
    </div>
  );
}

const markdownComponents: Components = {
  pre({ children }) { return <>{children}</>; },
  code({ className, children }) {
    const source = String(children).replace(/\n$/, "");
    const language = /language-([\w-]+)/.exec(className || "")?.[1];
    if (className || source.includes("\n")) return <CodeSnippet code={source} language={language} />;
    return <code className="rounded-md border border-line bg-raised px-1.5 py-0.5 font-mono text-[.86em]">{children}</code>;
  },
};

function Markdown({ content }: { content: string }) {
  return <div className="prose-chat min-w-0"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={markdownComponents}>{content}</ReactMarkdown></div>;
}

export function ChatWorkspace({ userEmail, plan, initialConversations, initialUsedToday }: Props) {
  const router = useRouter();
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [modelId, setModelId] = useState<ModelId>("zeus");
  const [draft, setDraft] = useState("");
  const [usedToday, setUsedToday] = useState(initialUsedToday);
  const [streaming, setStreaming] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [upgradeModel, setUpgradeModel] = useState<ModelId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const selectedModel = MODELS[modelId];
  const remaining = Math.max(0, plan.limits.dailyMessages - usedToday);
  const planLabel = plan.name;
  const groupedConversations = useMemo(() => conversations, [conversations]);

  function startNewChat() {
    abortRef.current?.abort();
    setStreaming(false);
    setActiveId(null);
    setMessages([]);
    setDraft("");
    setError(null);
    setMenuId(null);
    setSidebarOpen(false);
    textareaRef.current?.focus();
  }

  async function openConversation(conversation: Conversation) {
    if (streaming) abortRef.current?.abort();
    setActiveId(conversation.id);
    setModelId((conversation.model_id in MODELS ? conversation.model_id : "zeus") as ModelId);
    setLoadingThread(true);
    setError(null);
    setSidebarOpen(false);
    try {
      const response = await fetch("/api/conversations/" + conversation.id, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Couldn't load this conversation.");
      setMessages(payload.messages ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't load this conversation.");
    } finally {
      setLoadingThread(false);
    }
  }

  async function handleRename(conversation: Conversation) {
    const title = renameDraft.trim();
    if (!title) return;
    const response = await fetch("/api/conversations/" + conversation.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error || "Couldn't rename the conversation.");
      return;
    }
    setConversations((current) => current.map((item) => item.id === conversation.id ? { ...item, title } : item));
    setRenamingId(null);
    setMenuId(null);
  }

  async function handleDelete(conversation: Conversation) {
    const confirmed = window.confirm("Delete this conversation and its messages?");
    if (!confirmed) return;
    const response = await fetch("/api/conversations/" + conversation.id, { method: "DELETE" });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setError(payload.error || "Couldn't delete the conversation.");
      return;
    }
    setConversations((current) => current.filter((item) => item.id !== conversation.id));
    if (activeId === conversation.id) {
      setActiveId(null);
      setMessages([]);
    }
    setMenuId(null);
  }

  async function handleSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const prompt = draft.trim();
    if (!prompt || streaming) return;
    setError(null);
    setDraft("");
    setStreaming(true);
    const userMessage: ChatMessage = { id: "local-user-" + Date.now(), role: "user", content: prompt };
    const assistantId = "local-assistant-" + Date.now();
    setMessages((current) => [...current, userMessage, { id: assistantId, role: "assistant", content: "" }]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, modelId, prompt }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Atlas couldn't complete that request.");
      }
      if (!response.body) throw new Error("Streaming is not available in this browser.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        let boundary = buffer.indexOf("\n\n");
        while (boundary >= 0) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const eventLine = block.split("\n").find((line) => line.startsWith("event:"));
          const dataLine = block.split("\n").find((line) => line.startsWith("data:"));
          if (eventLine && dataLine) {
            const eventName = eventLine.slice(6).trim();
            const payload = JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
            if (eventName === "meta") {
              const nextId = String(payload.conversationId);
              setActiveId(nextId);
              setUsedToday(Number(payload.usedToday ?? usedToday));
              const nextConversation: Conversation = {
                id: nextId,
                title: String(payload.title || "New chat"),
                model_id: modelId,
                updated_at: new Date().toISOString(),
              };
              setConversations((current) => [nextConversation, ...current.filter((item) => item.id !== nextId)]);
            } else if (eventName === "delta") {
              const delta = String(payload.text || "");
              if (delta) setMessages((current) => current.map((item) => item.id === assistantId ? { ...item, content: item.content + delta } : item));
            } else if (eventName === "error") {
              setError(String(payload.message || "The model returned an error."));
            } else if (eventName === "done") {
              setUsedToday(Number(payload.usedToday ?? usedToday + 1));
            }
          }
          boundary = buffer.indexOf("\n\n");
        }
      }
      setConversations((current) => current.map((item) => item.id === activeId ? { ...item, updated_at: new Date().toISOString() } : item));
    } catch (caught) {
      if (!(caught instanceof Error && caught.name === "AbortError")) {
        setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
        setMessages((current) => current.filter((item) => item.id !== assistantId || item.content.length > 0));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      router.refresh();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("atlas-theme", next); } catch { /* no-op */ }
  }

  return (
    <div className="flex h-dvh min-h-[32rem] overflow-hidden bg-bg">
      {sidebarOpen && <button aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-overlay/70 md:hidden" />}
      <aside className={"fixed inset-y-0 left-0 z-40 flex w-[17rem] shrink-0 flex-col border-r border-line bg-surface transition-transform duration-200 md:relative md:translate-x-0 " + (sidebarOpen ? "translate-x-0" : "-translate-x-full md:hidden")}>
        <div className="flex h-[4.25rem] items-center justify-between border-b border-line px-4">
          <Wordmark />
          <button type="button" onClick={() => setSidebarOpen(false)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg md:flex" aria-label="Collapse sidebar"><PanelLeftClose className="size-4" /></button>
        </div>
        <div className="p-3">
          <button type="button" onClick={startNewChat} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 text-sm font-semibold text-accent-fg transition hover:brightness-110">
            <Plus className="size-4" /> New chat
            <span className="ml-auto rounded-md border border-black/10 px-1.5 py-0.5 text-[9px] font-medium opacity-70">⌘ K</span>
          </button>
          <Link href="/pricing" className="mt-2 flex h-10 items-center gap-2 rounded-xl px-3 text-xs text-muted transition hover:bg-hover hover:text-fg"><Sparkles className="size-4" /> Explore plans <ArrowUp className="ml-auto size-3 rotate-45" /></Link>
        </div>
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-subtle">Your conversations</p>
          <span className="text-[10px] tabular-nums text-subtle">{groupedConversations.length}</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {groupedConversations.length === 0 ? (
            <div className="mx-2 mt-3 rounded-xl border border-dashed border-line px-3 py-5 text-center">
              <MessageSquare className="mx-auto size-4 text-subtle" />
              <p className="mt-2 text-xs text-muted">Your chats will show up here.</p>
            </div>
          ) : groupedConversations.map((conversation) => (
            <div key={conversation.id} className={"group relative mb-1 flex items-center rounded-xl transition " + (activeId === conversation.id ? "bg-hover" : "hover:bg-hover")}>
              {renamingId === conversation.id ? (
                <form className="flex min-w-0 flex-1 items-center gap-1 p-1" onSubmit={(event) => { event.preventDefault(); void handleRename(conversation); }}>
                  <input autoFocus value={renameDraft} onChange={(event) => setRenameDraft(event.target.value)} className="h-8 min-w-0 flex-1 rounded-lg border border-line-strong bg-raised px-2 text-xs outline-none focus:border-accent" maxLength={200} />
                  <button type="submit" className="grid size-8 place-items-center rounded-lg text-success hover:bg-raised" aria-label="Save name"><Check className="size-3.5" /></button>
                  <button type="button" onClick={() => setRenamingId(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-raised" aria-label="Cancel rename"><X className="size-3.5" /></button>
                </form>
              ) : (
                <>
                  <button type="button" onClick={() => void openConversation(conversation)} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left">
                    <MessageSquare className="size-3.5 shrink-0 text-subtle" />
                    <span className="truncate text-xs text-fg">{conversation.title}</span>
                  </button>
                  <button type="button" onClick={() => setMenuId(menuId === conversation.id ? null : conversation.id)} className={"mr-1 grid size-7 shrink-0 place-items-center rounded-lg text-subtle transition hover:bg-raised hover:text-fg " + (menuId === conversation.id ? "visible" : "md:invisible md:group-hover:visible")} aria-label="Conversation actions"><Ellipsis className="size-4" /></button>
                  {menuId === conversation.id && <div className="absolute right-2 top-9 z-20 w-36 rounded-xl border border-line-strong bg-raised p-1.5 shadow-pop">
                    <button type="button" onClick={() => { setRenamingId(conversation.id); setRenameDraft(conversation.title); setMenuId(null); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-hover"><Pencil className="size-3.5" /> Rename</button>
                    <button type="button" onClick={() => void handleDelete(conversation)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-danger hover:bg-danger-soft"><Trash2 className="size-3.5" /> Delete</button>
                  </div>}
                </>
              )}
            </div>
          ))}
        </div>
        <div className="border-t border-line p-3">
          <div className="mb-3 rounded-xl border border-line bg-raised p-3">
            <div className="flex items-center justify-between"><span className="text-xs font-medium">{planLabel}</span><Link href="/pricing" className="text-[10px] text-accent hover:underline">Upgrade</Link></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all" style={{ width: Math.min(100, (usedToday / Math.max(1, plan.limits.dailyMessages)) * 100) + "%" }} /></div>
            <p className="mt-2 text-[10px] text-subtle">{remaining.toLocaleString()} of {plan.limits.dailyMessages.toLocaleString()} messages left today</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl px-2 py-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-hover text-xs font-semibold">{(userEmail || "A").slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{userEmail || "Your account"}</p><p className="text-[10px] text-subtle">{planLabel}</p></div>
            <ThemeToggle />
            <form action="/auth/signout" method="post"><button type="submit" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg" title="Sign out"><LogOut className="size-4" /></button></form>
          </div>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-20 flex h-[4.25rem] shrink-0 items-center justify-between border-b border-line bg-bg/90 px-3 backdrop-blur-xl sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {!sidebarOpen && <button type="button" onClick={() => setSidebarOpen(true)} className="grid size-9 place-items-center rounded-xl text-muted hover:bg-hover hover:text-fg" aria-label="Open sidebar"><Menu className="size-4" /></button>}
            <div className="relative">
              <button type="button" onClick={() => setModelMenuOpen((open) => !open)} className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-medium transition hover:border-line-strong">
                <span className="grid size-5 place-items-center rounded-md bg-accent-soft text-accent"><Sparkles className="size-3" /></span>
                <span>{selectedModel.name}</span><ChevronDown className="size-3.5 text-subtle" />
              </button>
              {modelMenuOpen && <div className="absolute left-0 top-11 z-50 w-[17.5rem] rounded-2xl border border-line-strong bg-raised p-2 shadow-pop">
                <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.15em] text-subtle">Choose a model</p>
                {MODEL_ORDER.map((id) => {
                  const model = MODELS[id];
                  const allowed = plan.models.includes(id);
                  return <button key={id} type="button" onClick={() => { setModelMenuOpen(false); if (allowed) setModelId(id); else setUpgradeModel(id); }} className={"flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition " + (allowed ? "hover:bg-hover" : "cursor-pointer opacity-45 hover:bg-hover")}>
                    <div className={"grid size-8 place-items-center rounded-xl " + (modelId === id ? "bg-accent-soft text-accent" : "bg-surface text-muted")}>{allowed ? <Sparkles className="size-4" /> : <LockKeyhole className="size-4" />}</div>
                    <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{model.name}</p><p className="mt-0.5 truncate text-[10px] text-subtle">{model.tagline}</p></div>
                    <span className="text-[9px] uppercase tracking-wider text-subtle">{allowed ? "Available" : "Locked"}</span>
                  </button>;
                })}
                <div className="mt-1 border-t border-line px-2 pt-2 text-[10px] text-subtle">Your plan: {planLabel}</div>
              </div>}
            </div>
            <span className="hidden truncate text-xs text-subtle sm:block">{activeId ? conversations.find((item) => item.id === activeId)?.title : "New conversation"}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[10px] text-subtle sm:inline-flex">Atlas AI <span className="mx-1.5">·</span> by OpenMinde AI</span>
            <button type="button" onClick={toggleTheme} className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-hover hover:text-fg" title="Toggle theme"><Sun className="hidden size-4 [html[data-theme=light]_&]:block" /><Moon className="size-4 [html[data-theme=light]_&]:hidden" /></button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pb-6 pt-7 sm:px-8 sm:pt-10">
            {loadingThread ? <div className="grid flex-1 place-items-center"><div className="size-6 animate-spin rounded-full border-2 border-line border-t-accent" /></div> : messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center pb-12 text-center">
                <div className="mb-7 grid size-14 place-items-center rounded-[1.3rem] border border-line bg-surface text-accent shadow-pop"><LogoMark className="size-7" /></div>
                <p className="text-xs font-semibold uppercase tracking-[.2em] text-accent">Atlas AI</p>
                <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-5xl">Where should we begin?</h1>
                <p className="mt-4 max-w-md text-sm leading-7 text-muted">Ask a question, explore an idea, or work through something difficult. We can start anywhere.</p>
                <div className="mt-9 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                  {[
                    ["Explain something clearly", "Explain a complex topic in simple, clear steps."],
                    ["Help me build an idea", "Help me turn this rough idea into a practical plan."],
                    ["Write or improve something", "Help me improve a piece of writing while keeping it natural."],
                    ["Debug some code", "Help me understand and fix this code issue."],
                  ].map(([label, prompt]) => <button key={label} type="button" onClick={() => { setDraft(prompt); textareaRef.current?.focus(); }} className="rounded-xl border border-line bg-surface px-4 py-3.5 text-left text-xs text-muted transition hover:border-line-strong hover:bg-hover hover:text-fg">{label}<ArrowUp className="float-right size-3.5 rotate-45 text-subtle" /></button>)}
                </div>
              </div>
            ) : (
              <div className="space-y-8 pb-8">
                {messages.map((message) => <article key={message.id} className={message.role === "user" ? "flex justify-end" : "flex items-start gap-3 sm:gap-4"}>
                  {message.role === "assistant" && <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><LogoMark className="size-4.5" /></div>}
                  <div className={message.role === "user" ? "max-w-[88%] rounded-2xl rounded-br-md border border-line bg-raised px-4 py-3 sm:max-w-[78%]" : "min-w-0 flex-1 pt-0.5"}>
                    {message.role === "assistant" ? <>{message.content ? <Markdown content={message.content} /> : <div className="flex items-center gap-2 py-2 text-xs text-subtle"><span className="flex gap-1"><span className="size-1.5 animate-pulse rounded-full bg-accent" /><span className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" /><span className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" /></span> Atlas is thinking</div>}</> : <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>}
                  </div>
                </article>)}
              </div>
            )}
            {error && <div role="alert" className="mb-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-xs leading-5 text-danger">{error}</div>}
          </div>
        </div>

        <div className="shrink-0 px-3 pb-3 pt-2 sm:px-6 sm:pb-5">
          <div className="mx-auto max-w-4xl">
            <form onSubmit={handleSubmit} className="rounded-2xl border border-line-strong bg-surface shadow-pop transition focus-within:border-accent/60">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder="Message Atlas…"
                aria-label="Message Atlas"
                className="max-h-40 min-h-[3.4rem] w-full resize-none bg-transparent px-4 pb-2 pt-4 text-sm leading-6 outline-none placeholder:text-subtle"
              />
              <div className="flex items-center justify-between gap-3 px-3 pb-3">
                <div className="flex min-w-0 items-center gap-2 text-[10px] text-subtle"><span className="rounded-md border border-line px-2 py-1">{selectedModel.name}</span><span className="hidden sm:inline">Shift + Enter for a new line</span></div>
                {streaming ? <button type="button" onClick={() => abortRef.current?.abort()} className="inline-flex h-9 items-center gap-2 rounded-xl border border-line-strong px-3 text-xs font-medium text-muted transition hover:bg-hover hover:text-fg"><span className="size-2 rounded-sm bg-current" /> Stop</button> : <button type="submit" disabled={!draft.trim()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-fg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><ArrowUp className="size-4" /></button>}
              </div>
            </form>
            <p className="mt-2 text-center text-[10px] text-subtle">Atlas can make mistakes. Check important information.</p>
          </div>
        </div>
      </section>

      {upgradeModel && <div className="fixed inset-0 z-[70] grid place-items-center bg-overlay/80 px-4 py-8" role="dialog" aria-modal="true" aria-labelledby="upgrade-title" onClick={() => setUpgradeModel(null)}>
        <div className="w-full max-w-sm rounded-2xl border border-line-strong bg-raised p-6 shadow-pop" onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => setUpgradeModel(null)} className="float-right grid size-8 place-items-center rounded-lg text-muted hover:bg-hover" aria-label="Close"><X className="size-4" /></button>
          <div className="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent"><LockKeyhole className="size-5" /></div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[.16em] text-accent">Model locked</p>
          <h2 id="upgrade-title" className="mt-2 text-xl font-semibold">Unlock {MODELS[upgradeModel].name}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{MODELS[upgradeModel].description} Upgrade your plan to use this model in Atlas.</p>
          <Link href="/pricing" className="mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-fg transition hover:brightness-110">Explore plans <ArrowUp className="size-4 rotate-45" /></Link>
          <button type="button" onClick={() => setUpgradeModel(null)} className="mt-3 w-full rounded-xl py-2 text-xs text-muted hover:text-fg">Maybe later</button>
        </div>
      </div>}
    </div>
  );
}
