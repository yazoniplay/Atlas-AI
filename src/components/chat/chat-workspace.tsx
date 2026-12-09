"use client";

import {
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  LockKeyhole,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { LogoMark, Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { MODELS, MODEL_ORDER, type ModelId } from "@/config/models";
import type { PlanConfig } from "@/config/plans";
import { cn } from "@/lib/utils";

type Conversation = {
  id: string;
  title: string;
  model_id: string;
  updated_at: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  model_id?: string | null;
  created_at?: string;
};

type Props = {
  userEmail: string | null;
  plan: PlanConfig;
  initialConversations: Conversation[];
  initialUsageTokens: number;
};

function reactNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(reactNodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return reactNodeText(node.props.children);
  return "";
}

function CodeBlock({ children }: { children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const code = reactNodeText(children).replace(/\n$/, "");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="atlas-code my-5 overflow-hidden rounded-xl border border-line">
      <div className="flex h-9 items-center justify-between border-b border-line px-3 text-[11px] text-muted">
        <span className="font-mono">CODE</span>
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-hover hover:text-fg"
          aria-label="Copy code"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 text-[12px] leading-6">
        {children}
      </pre>
    </div>
  );
}

const markdownComponents: Components = {
  pre({ children }) {
    return <CodeBlock>{children}</CodeBlock>;
  },
  code({ className, children }) {
    return (
      <code className={cn(
        "font-mono text-[.88em]",
        !className && "rounded border border-line bg-raised px-1.5 py-0.5",
        className,
      )}>
        {children}
      </code>
    );
  },
};

function Markdown({ content }: { content: string }) {
  return (
    <div className="prose-chat min-w-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function formatGroup(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const elapsed = Math.round((day.getTime() - itemDay.getTime()) / 86_400_000);
  if (elapsed <= 0) return "Today";
  if (elapsed === 1) return "Yesterday";
  if (elapsed < 7) return "Previous 7 days";
  return "Older";
}

function formatTokenCount(value: number): string {
  if (value >= 1_000_000) return (value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1) + "M";
  if (value >= 1_000) return (value / 1_000).toFixed(value >= 100_000 ? 0 : 1) + "K";
  return Math.round(value).toLocaleString();
}

export function ChatWorkspace({
  userEmail,
  plan,
  initialConversations,
  initialUsageTokens,
}: Props) {
  const router = useRouter();
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [modelId, setModelId] = useState<ModelId>("zeus");
  const [draft, setDraft] = useState("");
  const [usageTokens, setUsageTokens] = useState(initialUsageTokens);
  const [streaming, setStreaming] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [upgradeModel, setUpgradeModel] = useState<ModelId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selectedModel = MODELS[modelId];
  const usagePercent = Math.min(100, (usageTokens / Math.max(1, plan.limits.fiveHourTokens)) * 100);
  const visibleConversations = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return query
      ? conversations.filter((item) => item.title.toLowerCase().includes(query))
      : conversations;
  }, [conversations, searchText]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: streaming ? "auto" : "smooth" });
  }, [messages, loadingThread, streaming]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = Math.min(element.scrollHeight, 200) + "px";
  }, [draft]);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      const isMac = navigator.platform.toLowerCase().includes("mac");
      if ((isMac ? event.metaKey : event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        startNewChat();
      }
      if (event.key === "Escape") {
        setModelMenuOpen(false);
        setMenuId(null);
        setUpgradeModel(null);
        setSidebarOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function startNewChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setActiveId(null);
    setMessages([]);
    setDraft("");
    setError(null);
    setMenuId(null);
    setSidebarOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }

  async function openConversation(conversation: Conversation) {
    abortRef.current?.abort();
    setActiveId(conversation.id);
    setModelId((conversation.model_id in MODELS ? conversation.model_id : "zeus") as ModelId);
    setLoadingThread(true);
    setError(null);
    setSidebarOpen(false);
    try {
      const response = await fetch("/api/conversations/" + conversation.id, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Couldn't load this conversation.");
      setMessages(payload.messages ?? []);
    } catch (caught) {
      setMessages([]);
      setError(caught instanceof Error ? caught.message : "Couldn't load this conversation.");
    } finally {
      setLoadingThread(false);
    }
  }

  async function renameConversation(conversation: Conversation) {
    const title = renameDraft.trim();
    if (!title) return;
    const response = await fetch("/api/conversations/" + conversation.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload.error || "Couldn't rename this conversation.");
      return;
    }
    setConversations((items) =>
      items.map((item) => item.id === conversation.id ? { ...item, title } : item),
    );
    setRenamingId(null);
    setMenuId(null);
  }

  async function deleteConversation(conversation: Conversation) {
    if (!window.confirm("Delete this conversation? This cannot be undone.")) return;
    const response = await fetch("/api/conversations/" + conversation.id, {
      method: "DELETE",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload.error || "Couldn't delete this conversation.");
      return;
    }
    setConversations((items) => items.filter((item) => item.id !== conversation.id));
    if (activeId === conversation.id) {
      setActiveId(null);
      setMessages([]);
    }
    setMenuId(null);
  }

  async function submitMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const prompt = draft.trim();
    if (!prompt || streaming) return;

    setDraft("");
    setError(null);
    setStreaming(true);

    const now = Date.now();
    const userMessage: ChatMessage = {
      id: "local-user-" + now,
      role: "user",
      content: prompt,
    };
    const assistantId = "local-assistant-" + now;
    setMessages((items) => [
      ...items,
      userMessage,
      { id: assistantId, role: "assistant", content: "" },
    ]);

    let streamedConversationId = activeId;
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
        if (payload.code === "FIVE_HOUR_USAGE_LIMIT" && payload.resetAt) {
          const resetTime = new Date(String(payload.resetAt)).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          });
          throw new Error("You've reached your five-hour usage capacity. Your available capacity starts refreshing around " + resetTime + ".");
        }
        throw new Error(payload.error || "Atlas couldn't complete that request.");
      }
      if (!response.body) throw new Error("Streaming is not available in this browser.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let receivedDone = false;

      while (true) {
        const part = await reader.read();
        if (part.done) break;
        buffer += decoder.decode(part.value, { stream: true });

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
              streamedConversationId = nextId;
              setActiveId(nextId);
              setUsageTokens(Number(payload.usedTokens ?? usageTokens));
              const item: Conversation = {
                id: nextId,
                title: String(payload.title || "New chat"),
                model_id: modelId,
                updated_at: new Date().toISOString(),
              };
              setConversations((items) => [
                item,
                ...items.filter((existing) => existing.id !== nextId),
              ]);
            } else if (eventName === "delta") {
              const delta = String(payload.text || "");
              if (delta) {
                setMessages((items) =>
                  items.map((message) =>
                    message.id === assistantId
                      ? { ...message, content: message.content + delta }
                      : message,
                  ),
                );
              }
            } else if (eventName === "error") {
              throw new Error(String(payload.message || "The model request failed."));
            } else if (eventName === "done") {
              receivedDone = true;
              setUsageTokens(Number(payload.usedTokens ?? usageTokens));
            }
          }
          boundary = buffer.indexOf("\n\n");
        }
      }

      if (!receivedDone) {
        throw new Error("The response ended before Atlas finished. Please try again.");
      }

      setConversations((items) =>
        items.map((item) =>
          item.id === streamedConversationId
            ? { ...item, updated_at: new Date().toISOString() }
            : item,
        ),
      );
    } catch (caught) {
      if (!(caught instanceof Error && caught.name === "AbortError")) {
        setError(caught instanceof Error ? caught.message : "Something went wrong.");
        setMessages((items) =>
          items.filter((message) =>
            message.id !== assistantId && message.id !== userMessage.id
              ? true
              : message.id === assistantId && message.content.length > 0,
          ),
        );
        setDraft(prompt);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      router.refresh();
    }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitMessage();
    }
  }

  function updateDraft(value: string) {
    setDraft(value);
  }

  const grouped = useMemo(() => {
    const groups: { label: string; items: Conversation[] }[] = [];
    for (const conversation of visibleConversations) {
      const label = formatGroup(conversation.updated_at);
      const current = groups.find((group) => group.label === label);
      if (current) current.items.push(conversation);
      else groups.push({ label, items: [conversation] });
    }
    return groups;
  }, [visibleConversations]);

  return (
    <div className="atlas-app flex h-dvh min-h-[30rem] overflow-hidden bg-bg text-fg">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/55 md:hidden"
        />
      )}

      <aside
        className={cn(
          "atlas-sidebar fixed inset-y-0 left-0 z-40 flex w-[264px] shrink-0 flex-col border-r border-line bg-surface transition-transform duration-200 md:relative md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-line px-5">
          <Wordmark />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg md:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-3 pb-5 pt-4">
          <button
            type="button"
            onClick={startNewChat}
            className="flex h-10 w-full items-center gap-2 rounded-lg border border-line-strong px-3 text-[13px] font-medium text-fg transition hover:border-accent/50 hover:bg-hover"
          >
            <Plus className="size-4 text-accent" />
            New chat
            <kbd className="ml-auto rounded border border-line px-1.5 py-0.5 text-[10px] font-normal text-subtle">⌘ K</kbd>
          </button>
          <Link
            href="/pricing"
            className="mt-1 flex h-9 items-center gap-2 rounded-lg px-3 text-[12px] text-muted transition hover:bg-hover hover:text-fg"
          >
            <Sparkles className="size-3.5" />
            Plans & models
          </Link>
        </div>

        <div className="flex items-center justify-between px-5 pb-2">
          <span className="atlas-section-label">History</span>
          <span className="font-mono text-[10px] text-subtle">{visibleConversations.length}</span>
        </div>

        <div className="px-3 pb-2">
          <div className="flex h-9 items-center gap-2 rounded-lg border border-line bg-bg/70 px-2.5 text-muted focus-within:border-line-strong">
            <Search className="size-3.5 shrink-0" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search conversations"
              aria-label="Search conversations"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-fg outline-none placeholder:text-subtle"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText("")}
                aria-label="Clear search"
                className="text-subtle hover:text-fg"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 pt-2">
          {grouped.length === 0 ? (
            <p className="px-3 py-5 text-[12px] leading-5 text-subtle">
              {searchText ? "No conversations match that search." : "Your conversations will appear here."}
            </p>
          ) : (
            grouped.map((group) => (
              <section key={group.label} className="mb-5">
                <p className="px-3 pb-1.5 text-[10px] font-medium uppercase tracking-[.12em] text-subtle">
                  {group.label}
                </p>
                {group.items.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={cn(
                      "group relative mb-0.5 flex min-w-0 items-center rounded-lg",
                      activeId === conversation.id ? "bg-hover" : "hover:bg-hover/70",
                    )}
                  >
                    {renamingId === conversation.id ? (
                      <form
                        className="flex min-w-0 flex-1 items-center gap-1 p-1"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void renameConversation(conversation);
                        }}
                      >
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(event) => setRenameDraft(event.target.value)}
                          maxLength={200}
                          className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-2 text-[12px] outline-none focus:border-accent"
                        />
                        <button type="submit" className="grid size-7 place-items-center text-success" aria-label="Save name">
                          <Check className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setRenamingId(null)} className="grid size-7 place-items-center text-muted" aria-label="Cancel rename">
                          <X className="size-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void openConversation(conversation)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left"
                        >
                          <MessageSquare className="size-3.5 shrink-0 text-subtle" />
                          <span className="truncate text-[12px] text-fg">{conversation.title}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMenuId(menuId === conversation.id ? null : conversation.id)}
                          className={cn(
                            "mr-1 grid size-7 shrink-0 place-items-center rounded-md text-subtle hover:bg-raised hover:text-fg",
                            menuId === conversation.id ? "visible" : "invisible group-hover:visible focus:visible",
                          )}
                          aria-label="Conversation actions"
                        >
                          <Ellipsis className="size-4" />
                        </button>
                        {menuId === conversation.id && (
                          <div className="absolute right-1 top-9 z-20 w-36 rounded-lg border border-line-strong bg-raised p-1 shadow-xl">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conversation.id);
                                setRenameDraft(conversation.title);
                                setMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[12px] hover:bg-hover"
                            >
                              <Pencil className="size-3.5" /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteConversation(conversation)}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-danger hover:bg-danger-soft"
                            >
                              <Trash2 className="size-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </section>
            ))
          )}
        </div>

        <div className="border-t border-line p-3">
          <div className="mb-3 rounded-lg bg-raised/70 px-3 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium">{plan.name}</span>
              <Link href="/pricing" className="text-[11px] text-accent hover:underline">View plans</Link>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: usagePercent + "%" }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-subtle">
              {formatTokenCount(usageTokens)} / {formatTokenCount(plan.limits.fiveHourTokens)} tokens used · rolling 5 hours
            </p>
            <p className="mt-1 text-[10px] text-subtle">
              Context window · {formatTokenCount(plan.limits.contextTokens)} tokens
            </p>
          </div>
          <div className="flex items-center gap-2 px-1">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
              {(userEmail || "A").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-medium">{userEmail || "Your account"}</p>
              <p className="text-[10px] text-subtle">{plan.name}</p>
            </div>
            <ThemeToggle />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-hover hover:text-fg"
              >
                <LogOut className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-line px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="grid size-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg md:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((open) => !open)}
                aria-expanded={modelMenuOpen}
                className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-[12px] font-medium transition hover:bg-hover"
              >
                <span className="grid size-5 place-items-center rounded-md bg-accent-soft text-accent">
                  <Sparkles className="size-3" />
                </span>
                {selectedModel.name}
                <ChevronDown className="size-3.5 text-subtle" />
              </button>
              {modelMenuOpen && (
                <div className="absolute left-0 top-11 z-50 w-[288px] rounded-xl border border-line-strong bg-raised p-2 shadow-2xl">
                  <p className="px-2.5 pb-2 pt-1 text-[10px] font-medium uppercase tracking-[.12em] text-subtle">
                    Select a model
                  </p>
                  {MODEL_ORDER.map((id) => {
                    const model = MODELS[id];
                    const allowed = plan.models.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setModelMenuOpen(false);
                          if (allowed) setModelId(id);
                          else setUpgradeModel(id);
                        }}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition",
                          allowed ? "hover:bg-hover" : "opacity-45 hover:bg-hover",
                        )}
                      >
                        <span className={cn(
                          "grid size-8 place-items-center rounded-lg",
                          modelId === id ? "bg-accent-soft text-accent" : "bg-surface text-muted",
                        )}>
                          {allowed ? <Sparkles className="size-4" /> : <LockKeyhole className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-medium text-fg">{model.name}</span>
                          <span className="mt-0.5 block truncate text-[10px] text-subtle">{model.tagline}</span>
                        </span>
                        <span className="text-[9px] uppercase tracking-wider text-subtle">
                          {allowed ? "Included" : "Locked"}
                        </span>
                      </button>
                    );
                  })}
                  <div className="mt-1 border-t border-line px-2.5 pt-2 text-[10px] text-subtle">
                    Current plan: {plan.name}
                  </div>
                </div>
              )}
            </div>
            <span className="hidden text-[11px] text-subtle sm:block">
              {activeId ? conversations.find((item) => item.id === activeId)?.title : "New conversation"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-subtle">
            <span className="hidden sm:inline">Atlas AI <span className="px-1">/</span> OpenMinde AI</span>
            <ThemeToggle />
            <span className="h-4 w-px bg-line" />
            <span className="hidden sm:inline">Private workspace</span>
          </div>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[790px] flex-col px-5 pb-10 pt-8 sm:px-8 sm:pt-12">
            {loadingThread ? (
              <div className="grid flex-1 place-items-center">
                <span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 flex-col justify-center pb-10">
                <div className="mb-7 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.17em] text-accent">
                  <LogoMark className="size-4" />
                  Atlas AI <span className="text-subtle">/</span> Workspace
                </div>
                <h1 className="max-w-[620px] text-[38px] font-semibold leading-[1.08] tracking-[-.045em] sm:text-[50px]">
                  What are we working on?
                </h1>
                <p className="mt-4 max-w-[470px] text-[14px] leading-7 text-muted">
                  Ask a question, untangle an idea, or make something useful. Start with the problem; we’ll take it from there.
                </p>

                <div className="mt-10 max-w-[620px] border-t border-line">
                  <p className="py-3 text-[10px] font-medium uppercase tracking-[.13em] text-subtle">
                    A few ways to start
                  </p>
                  {[
                    ["Understand a difficult topic", "Explain a difficult topic clearly, with a useful example."],
                    ["Plan a project", "Help me turn this idea into a practical project plan."],
                    ["Review some code", "Help me find the problem in this code and explain the fix."],
                  ].map(([label, prompt]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        updateDraft(prompt);
                        textareaRef.current?.focus();
                      }}
                      className="group flex w-full items-center gap-4 border-t border-line py-3.5 text-left transition hover:pl-1"
                    >
                      <span className="flex-1 text-[13px] text-muted transition group-hover:text-fg">{label}</span>
                      <ArrowUp className="size-3.5 rotate-45 text-subtle transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-9 pb-8">
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className={message.role === "user" ? "flex justify-end" : "flex items-start gap-3.5"}
                  >
                    {message.role === "assistant" && (
                      <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
                        <LogoMark className="size-4" />
                      </span>
                    )}
                    <div className={message.role === "user"
                      ? "max-w-[88%] rounded-2xl rounded-br-md border border-line bg-raised px-4 py-3 sm:max-w-[78%]"
                      : "min-w-0 flex-1 pt-0.5"
                    }>
                      {message.role === "assistant" ? (
                        message.content
                          ? <Markdown content={message.content} />
                          : (
                            <div className="flex items-center gap-2 py-2 text-[12px] text-subtle">
                              <span className="flex gap-1">
                                <i className="size-1.5 animate-pulse rounded-full bg-accent" />
                                <i className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" />
                                <i className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" />
                              </span>
                              Thinking
                            </div>
                          )
                      ) : (
                        <p className="whitespace-pre-wrap text-[13px] leading-7">{message.content}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-3 text-[12px] leading-5 text-danger">
                {error}
              </div>
            )}
          </div>
        </div>

        <footer className="shrink-0 px-4 pb-4 pt-3 sm:px-7 sm:pb-6">
          <div className="mx-auto max-w-[790px]">
            <form
              onSubmit={submitMessage}
              className="rounded-xl border border-line-strong bg-surface transition focus-within:border-accent/60"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(event) => updateDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Message Atlas"
                aria-label="Message Atlas"
                className="block max-h-[200px] min-h-[54px] w-full resize-none bg-transparent px-4 pb-2 pt-4 text-[13px] leading-6 outline-none placeholder:text-subtle"
              />
              <div className="flex items-center justify-between px-3 pb-2.5">
                <span className="flex min-w-0 items-center gap-2 text-[10px] text-subtle">
                  <span className="rounded border border-line px-2 py-1">{selectedModel.name}</span>
                  <span className="hidden sm:inline">Enter to send · Shift + Enter for a new line</span>
                </span>
                {streaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="h-8 rounded-lg border border-line-strong px-3 text-[11px] font-medium text-muted transition hover:bg-hover hover:text-fg"
                  >
                    Stop
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="Send message"
                    className="grid size-8 place-items-center rounded-lg bg-accent text-accent-fg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                )}
              </div>
            </form>
            <p className="mt-2.5 text-center text-[10px] text-subtle">
              Atlas can make mistakes. Check important information.
            </p>
          </div>
        </footer>
      </main>

      {upgradeModel && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-black/65 px-4 py-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-title"
          onClick={() => setUpgradeModel(null)}
        >
          <div
            className="w-full max-w-[380px] rounded-xl border border-line-strong bg-raised p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUpgradeModel(null)}
              className="float-right grid size-8 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <LockKeyhole className="size-5 text-accent" />
            <p className="mt-5 text-[10px] font-medium uppercase tracking-[.14em] text-accent">Plan required</p>
            <h2 id="upgrade-title" className="mt-2 text-[21px] font-semibold tracking-tight">
              Unlock {MODELS[upgradeModel].name}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">
              {MODELS[upgradeModel].description}
            </p>
            <Link
              href="/pricing"
              className="mt-6 flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-[12px] font-semibold text-accent-fg transition hover:brightness-110"
            >
              Compare plans
            </Link>
            <button
              type="button"
              onClick={() => setUpgradeModel(null)}
              className="mt-2 w-full rounded-lg py-2 text-[11px] text-muted hover:text-fg"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
