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
  type UIEvent,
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
  Code2,
  Ellipsis,
  LockKeyhole,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  BrainCircuit,
  Cpu,
  Layers3,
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
  activity?: string[];
  model_id?: string | null;
  created_at?: string;
};

type ReasoningEffort = "low" | "medium" | "high" | "max";

const REASONING_OPTIONS: {
  id: ReasoningEffort;
  label: string;
  description: string;
}[] = [
  { id: "low", label: "Low", description: "Fast responses with lower token usage." },
  { id: "medium", label: "Medium", description: "Balanced effort for everyday work." },
  { id: "high", label: "High", description: "Deeper reasoning for harder tasks." },
  { id: "max", label: "Max", description: "Highest effort with a larger generation budget." },
];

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
  const [mode, setMode] = useState<"general" | "coding">("general");
  const [reasoningEffort, setReasoningEffort] = useState<ReasoningEffort>("medium");
  const [reasoningPreferenceReady, setReasoningPreferenceReady] = useState(false);
  const [reasoningMenuOpen, setReasoningMenuOpen] = useState(false);
  const [repoUrl, setRepoUrl] = useState("");
  const [draft, setDraft] = useState("");
  const [usageTokens, setUsageTokens] = useState(initialUsageTokens);
  const [streaming, setStreaming] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [upgradeModel, setUpgradeModel] = useState<ModelId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem("atlas-reasoning-effort-v2");
        if (saved && REASONING_OPTIONS.some((option) => option.id === saved)) {
          setReasoningEffort(saved as ReasoningEffort);
        }
      } catch {
        // Keep the default if browser storage is unavailable.
      } finally {
        setReasoningPreferenceReady(true);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!reasoningPreferenceReady) return;
    try {
      window.localStorage.setItem("atlas-reasoning-effort-v2", reasoningEffort);
    } catch {
      // The preference still works for this session without browser storage.
    }
  }, [reasoningEffort, reasoningPreferenceReady]);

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
    if (!element || !shouldAutoScrollRef.current) return;
    element.scrollTo({ top: element.scrollHeight, behavior: streaming ? "auto" : "smooth" });
    setShowScrollToBottom(false);
  }, [messages, loadingThread, streaming]);

  function handleChatScroll(event: UIEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    const isNearBottom = distanceFromBottom < 140;
    shouldAutoScrollRef.current = isNearBottom;
    setShowScrollToBottom(!isNearBottom);
  }

  function jumpToLatest() {
    shouldAutoScrollRef.current = true;
    setShowScrollToBottom(false);
    const element = scrollRef.current;
    element?.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }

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

  async function copyMessage(message: ChatMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      window.setTimeout(() => setCopiedMessageId((current) => current === message.id ? null : current), 1400);
    } catch {
      setError("Couldn't copy that message. Check your browser clipboard permissions.");
    }
  }

  function startNewChat() {
    shouldAutoScrollRef.current = true;
    setShowScrollToBottom(false);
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
    shouldAutoScrollRef.current = true;
    setShowScrollToBottom(false);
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
      { id: assistantId, role: "assistant", content: "", activity: [] },
    ]);

    let streamedConversationId = activeId;
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, modelId, mode, reasoningEffort, repoUrl: mode === "coding" ? repoUrl.trim() : "", prompt }),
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
            } else if (eventName === "activity") {
              const label = String(payload.label || "Working");
              const detail = typeof payload.detail === "string" ? payload.detail : "";
              const activityLine = detail ? label + " — " + detail : label;
              setMessages((items) =>
                items.map((message) =>
                  message.id === assistantId
                    ? { ...message, activity: [...(message.activity ?? []), activityLine] }
                    : message,
                ),
              );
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
    <div className="atlas-app atlas-motion-page flex h-[100dvh] min-h-[32rem] w-full overflow-hidden bg-bg text-fg">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="atlas-modal-backdrop fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] md:hidden"
        />
      )}

      <aside
        className={cn(
          "atlas-sidebar fixed inset-y-0 left-0 z-50 flex w-[286px] shrink-0 flex-col border-r border-line bg-surface transition-[width,transform] duration-200 md:relative md:z-10 md:translate-x-0",
          sidebarCollapsed ? "md:w-[72px]" : "md:w-[286px]",
          sidebarOpen ? "translate-x-0 atlas-sidebar-open" : "-translate-x-full",
        )}
      >
        <div className={cn("flex h-[64px] shrink-0 items-center border-b border-line/80", sidebarCollapsed ? "justify-center px-2" : "justify-between px-5")}>
          {sidebarCollapsed ? <LogoMark className="size-7 text-accent" /> : <Wordmark />}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-hover hover:text-fg md:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className={cn("space-y-1 pb-5 pt-4", sidebarCollapsed ? "px-2" : "px-3")}>
          <button
            type="button"
            onClick={startNewChat}
            title={sidebarCollapsed ? "New chat" : undefined}
            aria-label="New chat"
            className={cn("group flex h-11 w-full items-center rounded-xl border border-line-strong bg-raised text-left text-[13px] font-medium text-fg shadow-sm transition hover:border-accent/40 hover:bg-hover", sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3.5")}
          >
            <span className="grid size-7 place-items-center rounded-lg bg-accent text-accent-fg transition group-hover:scale-105">
              <Plus className="size-4" />
            </span>
            {!sidebarCollapsed && <>New chat<kbd className="ml-auto rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] font-normal text-subtle">⌘ K</kbd></>}
          </button>
          <Link
            href="/pricing"
            className={cn("flex h-10 items-center rounded-xl text-[12px] text-muted transition hover:bg-hover hover:text-fg", sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3.5")}
          >
            <Layers3 className="size-4" />
            {!sidebarCollapsed && "Explore models & plans"}
          </Link>
        </div>

        {!sidebarCollapsed && <div className="flex items-center justify-between px-5 pb-2.5">
          <span className="text-[11px] font-semibold tracking-[-.01em] text-muted">Your chats</span>
          <span className="rounded-full bg-hover px-2 py-0.5 font-mono text-[10px] tabular-nums text-subtle">{visibleConversations.length}</span>
        </div>}

        <div className={cn("relative pb-3", sidebarCollapsed ? "px-2" : "px-3")}>
          <div className={cn("flex h-10 items-center rounded-xl border border-line bg-bg/70 text-muted transition focus-within:border-line-strong focus-within:bg-raised", sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3")}>
            <Search className="size-3.5 shrink-0 text-subtle" />
            {!sidebarCollapsed && <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search chats"
              aria-label="Search conversations"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-fg outline-none placeholder:text-subtle"
            />}
            {searchText && !sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSearchText("")}
                aria-label="Clear search"
                className="grid size-5 place-items-center rounded text-subtle transition hover:bg-hover hover:text-fg"
              >
                <X className="size-3" />
              </button>
            )}
            {sidebarCollapsed && <button type="button" onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar to search chats" title="Search chats" className="absolute inset-0" />}
          </div>
        </div>

        <div className={cn("min-h-0 flex-1 overflow-y-auto pb-4 pt-1", sidebarCollapsed ? "px-2" : "px-2.5")}>
          {grouped.length === 0 ? (
            <div className={cn("mx-1 rounded-xl border border-dashed border-line text-center", sidebarCollapsed ? "px-1 py-3" : "px-3 py-5")}>
              <MessageSquare className="mx-auto size-4 text-subtle" />
              {!sidebarCollapsed && <>
                <p className="mt-2 text-[11px] font-medium text-muted">{searchText ? "No matching chats" : "No conversations yet"}</p>
                <p className="mt-1 text-[10px] leading-5 text-subtle">{searchText ? "Try a different search." : "Start a chat and it will appear here."}</p>
              </>}
            </div>
          ) : (
            grouped.map((group) => (
              <section key={group.label} className="mb-5">
                {!sidebarCollapsed && <p className="px-3 pb-1.5 pt-1 text-[10px] font-semibold text-subtle">{group.label}</p>}
                {group.items.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={cn(
                      "group relative mb-0.5 flex min-w-0 items-center rounded-xl transition",
                      sidebarCollapsed && "justify-center",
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
                          className="h-8 min-w-0 flex-1 rounded-lg border border-line-strong bg-raised px-2 text-[12px] outline-none focus:border-accent"
                        />
                        <button type="submit" className="grid size-7 place-items-center rounded-md text-success hover:bg-hover" aria-label="Save name">
                          <Check className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setRenamingId(null)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-hover" aria-label="Cancel rename">
                          <X className="size-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void openConversation(conversation)}
                          title={sidebarCollapsed ? conversation.title : undefined}
                          className={cn("flex min-w-0 flex-1 items-center py-2.5 text-left", sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3")}
                        >
                          <MessageSquare className={cn("size-3.5 shrink-0", activeId === conversation.id ? "text-accent" : "text-subtle")} />
                          {!sidebarCollapsed && <span className="truncate text-[12px] text-fg">{conversation.title}</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => setMenuId(menuId === conversation.id ? null : conversation.id)}
                          className={cn(
                            "mr-1 grid size-7 shrink-0 place-items-center rounded-lg text-subtle transition hover:bg-raised hover:text-fg",
                            sidebarCollapsed && "hidden",
                            menuId === conversation.id ? "visible" : "invisible group-hover:visible focus:visible",
                          )}
                          aria-label="Conversation actions"
                        >
                          <Ellipsis className="size-4" />
                        </button>
                        {menuId === conversation.id && (
                          <div className="absolute right-1 top-10 z-30 w-40 rounded-xl border border-line-strong bg-raised p-1.5 shadow-menu animate-pop">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conversation.id);
                                setRenameDraft(conversation.title);
                                setMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-fg transition hover:bg-hover"
                            >
                              <Pencil className="size-3.5 text-muted" /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteConversation(conversation)}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-danger transition hover:bg-danger-soft"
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

        <div className={cn("shrink-0 border-t border-line/80", sidebarCollapsed ? "p-2" : "p-3")}>
          {!sidebarCollapsed && <div className="mb-3 rounded-xl border border-line bg-raised/75 px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-fg">{plan.name}</p>
                <p className="mt-0.5 text-[10px] text-subtle">Usage · rolling 5 hours</p>
              </div>
              <Link href="/pricing" className="text-[10px] font-semibold text-accent transition hover:text-accent-hover">Upgrade</Link>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: usagePercent + "%" }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-subtle">
              <span>{formatTokenCount(usageTokens)} model tokens used</span>
              <span>{formatTokenCount(plan.limits.fiveHourTokens)} model-token allowance</span>
            </div>
            <p className="mt-1.5 text-[10px] text-subtle">{formatTokenCount(plan.limits.contextTokens)} context window</p>
          </div>}

          <div className={cn("flex items-center gap-2 rounded-xl py-1", sidebarCollapsed ? "flex-col justify-center px-0" : "px-1")}>
            <div className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-raised text-[11px] font-semibold text-fg">
              {(userEmail || "A").slice(0, 1).toUpperCase()}
            </div>
            {!sidebarCollapsed && <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-fg">{userEmail || "Your account"}</p>
              <p className="mt-0.5 text-[10px] text-subtle">{plan.name}</p>
            </div>}
            {!sidebarCollapsed && <ThemeToggle />}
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

      <main className="flex min-w-0 flex-1 flex-col bg-bg">
        <header className="relative z-20 flex h-[62px] shrink-0 items-center justify-between border-b border-line/70 bg-bg/95 px-3 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden size-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-hover hover:text-fg md:grid"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => { setSidebarCollapsed(false); setSidebarOpen(true); }}
              aria-label="Open chat history"
              className="grid size-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-hover hover:text-fg md:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((open) => !open)}
                aria-expanded={modelMenuOpen}
                aria-haspopup="menu"
                className="group inline-flex h-10 items-center gap-2 rounded-xl px-2.5 text-left transition hover:bg-hover"
              >
                <span className="grid size-7 place-items-center rounded-lg bg-accent-soft text-accent">
                  <LogoMark className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-4 tracking-[-.02em] text-fg">Atlas</span>
                  <span className="block text-[10px] leading-4 text-muted">{selectedModel.name}</span>
                </span>
                <ChevronDown className="ml-1 size-3.5 text-subtle transition group-hover:text-fg" />
              </button>

              {modelMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close model menu"
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setModelMenuOpen(false)}
                  />
                  <div role="menu" className="absolute left-0 top-[calc(100%+8px)] z-40 w-[min(320px,calc(100vw-24px))] rounded-2xl border border-line-strong bg-raised p-2 shadow-menu animate-pop">
                    <div className="px-3 pb-2 pt-2">
                      <p className="text-[12px] font-semibold text-fg">Choose your model</p>
                      <p className="mt-0.5 text-[10px] text-subtle">Switch models whenever you need.</p>
                    </div>
                    {MODEL_ORDER.map((id) => {
                      const model = MODELS[id];
                      const allowed = plan.models.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setModelMenuOpen(false);
                            if (allowed) {
                              setModelId(id);
                            } else setUpgradeModel(id);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition",
                            modelId === id ? "bg-accent-soft" : "hover:bg-hover",
                            !allowed && "opacity-55",
                          )}
                        >
                          <span className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-xl",
                            modelId === id ? "bg-accent text-accent-fg" : "bg-surface text-muted",
                          )}>
                            {allowed ? <Cpu className="size-4" /> : <LockKeyhole className="size-4" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-[12px] font-semibold text-fg">
                              {model.name}
                              {modelId === id && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[9px] font-semibold text-accent">Active</span>}
                            </span>
                            <span className="mt-0.5 block text-[10px] leading-4 text-muted">{model.tagline}</span>
                          </span>
                          <span className="text-[9px] font-medium uppercase tracking-wide text-subtle">{allowed ? "Included" : "Upgrade"}</span>
                        </button>
                      );
                    })}
                    <div className="mt-1 border-t border-line px-3 py-2.5 text-[10px] text-subtle">
                      Current plan: <span className="font-medium text-muted">{plan.name}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
            {activeId && (
              <>
                <span className="hidden h-5 w-px bg-line sm:block" />
                <span className="hidden max-w-[280px] truncate text-[12px] text-muted sm:block">
                  {conversations.find((item) => item.id === activeId)?.title || "Conversation"}
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-full border border-line bg-raised/70 px-3 py-1.5 text-[10px] text-muted sm:flex">
              <span className="size-1.5 rounded-full bg-success" />
              {formatTokenCount(Math.max(0, plan.limits.fiveHourTokens - usageTokens))} model tokens left
            </div>
            <ThemeToggle />
          </div>
        </header>

        <div ref={scrollRef} onScroll={handleChatScroll} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex min-h-full w-full max-w-[860px] flex-col px-4 pb-8 pt-7 sm:px-8 sm:pt-10">
            {loadingThread ? (
              <div className="grid flex-1 place-items-center">
                <div className="flex items-center gap-3 rounded-full border border-line bg-raised px-4 py-2.5 text-[12px] text-muted shadow-sm">
                  <span className="size-3.5 animate-spin rounded-full border-2 border-line border-t-accent" />
                  Loading conversation
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="atlas-empty-state flex flex-1 flex-col justify-center pb-10">
                <div className="mx-auto w-full max-w-[680px]">
                  <div className="mb-5 flex justify-center">
                    <span className="atlas-empty-mark grid size-11 place-items-center rounded-2xl border border-line bg-raised text-accent shadow-sm">
                      <LogoMark className="size-6" />
                    </span>
                  </div>
                  <h1 key={mode} className="atlas-mode-content text-center text-[30px] font-semibold leading-tight tracking-[-.055em] text-fg sm:text-[40px]">
                    {mode === "coding" ? "What are we building?" : "What can I help with?"}
                  </h1>
                  <p key={mode + "-subtitle"} className="atlas-mode-content mt-2 text-center text-[13px] text-muted">
                    {mode === "coding"
                      ? "Inspect a repository, solve a bug, or turn an idea into working code. Atlas can check current documentation when needed."
                      : "Ask anything, explore an idea, or get something done. Atlas can research live sources automatically when the answer needs it."}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                    {(mode === "coding"
                      ? [
                          ["Debug an error", "Help me trace the root cause of this error and propose a safe fix."],
                          ["Review code", "Review this code for bugs, security issues, and maintainability."],
                          ["Build a feature", "Help me plan and implement this feature in small, testable steps."],
                        ]
                      : [
                          ["Explain a concept", "Explain a difficult concept with a clear example."],
                          ["Help me code", "Help me understand, debug and improve this code."],
                          ["Plan a project", "Turn an idea into a practical plan with clear next steps."],
                        ]).map(([label, prompt]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          updateDraft(prompt);
                          textareaRef.current?.focus();
                        }}
                        className="rounded-full border border-line bg-raised px-3.5 py-2 text-[11px] font-medium text-muted transition hover:border-line-strong hover:bg-hover hover:text-fg"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[760px] space-y-9 pb-8">
                {messages.map((message) => {
                  const responseModel = message.model_id && message.model_id in MODELS
                    ? MODELS[message.model_id as ModelId]
                    : selectedModel;
                  return (
                    <article
                      key={message.id}
                      className={cn("atlas-message-enter", message.role === "user" ? "flex justify-end" : "group flex items-start gap-3 sm:gap-4")}
                    >
                      {message.role === "assistant" ? (
                        <>
                          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border border-line bg-raised text-accent shadow-sm">
                            <LogoMark className="size-[17px]" />
                          </span>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="mb-2 flex items-center gap-2">
                              <span className="text-[12px] font-semibold text-fg">Atlas</span>
                              <span className="text-[10px] text-subtle">{responseModel.name}</span>
                            </div>
                            {message.activity && message.activity.length > 0 && (
                              <details open={!message.content} className="mb-3 max-w-[620px] rounded-xl border border-line bg-raised/65 px-3.5 py-2.5 text-[11px] text-muted">
                                <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-fg">
                                  <span className={cn("atlas-activity-indicator size-1.5 rounded-full", streaming && !message.content ? "bg-accent" : "bg-success")} />
                                  {message.content ? "Activity" : message.activity[message.activity.length - 1]}
                                  <span className="ml-auto text-[10px] text-subtle">{message.activity.length} steps</span>
                                </summary>
                                <ol className="mt-2 space-y-2 border-l border-line pl-3.5">
                                  {message.activity.map((item, index) => (
                                    <li key={index} className="atlas-activity-step leading-5" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>{item}</li>
                                  ))}
                                </ol>
                              </details>
                            )}
                            {message.content ? (
                              <Markdown content={message.content} />
                            ) : (
                              <div className="flex items-center gap-2.5 py-2 text-[12px] text-muted">
                                <span className="flex gap-1">
                                  <i className="size-1.5 animate-pulse rounded-full bg-accent" />
                                  <i className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" />
                                  <i className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" />
                                </span>
                                {streaming ? "Working" : "Preparing response"}
                              </div>
                            )}
                            {message.content && (
                              <div className="mt-3 flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => void copyMessage(message)}
                                  className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[10px] text-subtle transition hover:bg-hover hover:text-fg"
                                  aria-label="Copy response"
                                >
                                  {copiedMessageId === message.id ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                                  {copiedMessageId === message.id ? "Copied" : "Copy"}
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="max-w-[88%] rounded-[22px] rounded-br-md border border-line bg-raised px-4 py-3.5 shadow-[0_1px_2px_rgb(0_0_0/.025)] sm:max-w-[78%] sm:px-5">
                          <p className="whitespace-pre-wrap break-words text-[14px] leading-7 text-fg">{message.content}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {error && (
              <div role="alert" className="mx-auto mb-4 flex w-full max-w-[760px] items-start gap-3 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-[12px] leading-5 text-danger">
                <span className="min-w-0 flex-1">{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss error" className="grid size-6 shrink-0 place-items-center rounded-md transition hover:bg-danger/10">
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>
          {showScrollToBottom && messages.length > 0 && (
            <button
              type="button"
              onClick={jumpToLatest}
              className="absolute bottom-4 left-1/2 z-10 flex h-9 -translate-x-1/2 items-center gap-2 rounded-full border border-line-strong bg-raised px-3.5 text-[11px] font-semibold text-fg shadow-menu transition hover:bg-hover"
            >
              <ArrowUp className="size-3.5 rotate-180" />
              Jump to latest
            </button>
          )}
        </div>

        <footer className="shrink-0 bg-bg px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:pb-5">
          <div className="mx-auto max-w-[820px]">
            <form
              onSubmit={submitMessage}
              className="atlas-composer rounded-[24px] border border-line-strong bg-raised shadow-[0_8px_32px_rgb(0_0_0/.07)] transition focus-within:border-accent/45 focus-within:shadow-[0_8px_34px_rgb(0_0_0/.09)]"
            >
              {mode === "coding" && (
                <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
                  <Code2 className="size-3.5 shrink-0 text-accent" />
                  <input
                    type="url"
                    value={repoUrl}
                    onChange={(event) => setRepoUrl(event.target.value)}
                    placeholder="Connect a public GitHub repository (optional)"
                    aria-label="Public GitHub repository URL"
                    className="min-w-0 flex-1 bg-transparent text-[11px] text-fg outline-none placeholder:text-subtle"
                    autoComplete="url"
                    spellCheck={false}
                  />
                  <span className="shrink-0 rounded-full border border-line px-2 py-1 text-[9px] font-medium text-muted">READ ONLY</span>
                </div>
              )}
              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(event) => updateDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder={mode === "coding"
                  ? "Ask Atlas to build, debug, or review code…"
                  : "Message Atlas"}
                aria-label="Message Atlas"
                className="block max-h-[220px] min-h-[58px] w-full resize-none bg-transparent px-5 pb-2 pt-[18px] text-[14px] leading-6 text-fg outline-none placeholder:text-subtle"
              />
              <div className="flex items-center justify-between gap-3 px-3 pb-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface/70 px-2.5 text-[10px] font-medium text-muted">
                    <Cpu className="size-3 text-accent" />
                    {selectedModel.name}
                  </span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setReasoningMenuOpen((open) => !open)}
                      disabled={streaming}
                      aria-expanded={reasoningMenuOpen}
                      aria-haspopup="menu"
                      title={"Reasoning effort: " + reasoningEffort}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface/70 px-2.5 text-[10px] font-medium text-muted transition hover:border-line-strong hover:text-fg disabled:opacity-50"
                    >
                      <BrainCircuit className="size-3.5 text-accent" />
                      <span className="hidden sm:inline">Reasoning</span>
                      <span className="font-semibold capitalize text-fg">{reasoningEffort}</span>
                      <ChevronDown className="size-3 text-subtle" />
                    </button>
                    {reasoningMenuOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close reasoning menu"
                          className="fixed inset-0 z-30 cursor-default"
                          onClick={() => setReasoningMenuOpen(false)}
                        />
                        <div role="menu" aria-label="Choose reasoning effort" className="absolute bottom-[calc(100%+10px)] left-0 z-40 w-[min(290px,calc(100vw-28px))] rounded-2xl border border-line-strong bg-raised p-2 shadow-menu animate-pop">
                          <div className="px-3 pb-2 pt-2">
                            <p className="text-[12px] font-semibold text-fg">Reasoning effort</p>
                            <p className="mt-0.5 text-[10px] leading-4 text-subtle">Choose how much effort Atlas spends on this request.</p>
                          </div>
                          {REASONING_OPTIONS.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={reasoningEffort === option.id}
                              onClick={() => {
                                setReasoningEffort(option.id);
                                setReasoningMenuOpen(false);
                              }}
                              className={cn(
                                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition",
                                reasoningEffort === option.id ? "bg-accent-soft" : "hover:bg-hover",
                              )}
                            >
                              <span className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-lg",
                                reasoningEffort === option.id ? "bg-accent text-accent-fg" : "bg-surface text-muted",
                              )}>
                                {reasoningEffort === option.id ? <Check className="size-3.5" /> : <BrainCircuit className="size-3.5" />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-semibold text-fg">{option.label}</span>
                                <span className="mt-0.5 block text-[10px] leading-4 text-muted">{option.description}</span>
                              </span>
                            </button>
                          ))}
                          <p className="border-t border-line px-3 pb-1 pt-2 text-[9px] leading-4 text-subtle">
                            Max uses the highest reasoning level supported by the selected model and allows a larger generation budget.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode((current) => current === "coding" ? "general" : "coding")}
                    aria-pressed={mode === "coding"}
                    title={mode === "coding" ? "Switch to general mode" : "Enable coding mode"}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-medium transition",
                      mode === "coding"
                        ? "border-accent/35 bg-accent/10 text-accent"
                        : "border-line bg-surface/70 text-muted hover:border-line-strong hover:text-fg",
                    )}
                  >
                    <Code2 className="size-3.5" />
                    Code
                  </button>
                  <span className="hidden text-[10px] text-subtle sm:inline">Shift + Enter for a new line</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {streaming ? (
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-[11px] font-semibold text-fg transition hover:bg-hover"
                    >
                      <span className="size-2 rounded-[2px] bg-current" />
                      Stop
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      aria-label="Send message"
                      className="grid size-9 place-items-center rounded-full bg-accent text-accent-fg shadow-sm transition hover:scale-[1.04] hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:scale-100"
                    >
                      <ArrowUp className="size-4" />
                    </button>
                  )}
                </div>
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
          className="atlas-modal-backdrop fixed inset-0 z-[70] grid place-items-center bg-black/45 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-title"
          onClick={() => setUpgradeModel(null)}
        >
          <div
            className="atlas-modal-card w-full max-w-[390px] rounded-2xl border border-line-strong bg-raised p-6 shadow-frame"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUpgradeModel(null)}
              className="float-right grid size-8 place-items-center rounded-lg text-muted transition hover:bg-hover hover:text-fg"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
              <LockKeyhole className="size-5" />
            </span>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[.14em] text-accent">Plan required</p>
            <h2 id="upgrade-title" className="mt-2 text-[22px] font-semibold tracking-[-.04em]">
              Unlock {MODELS[upgradeModel].name}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">
              {MODELS[upgradeModel].description}
            </p>
            <Link
              href="/pricing"
              className="mt-6 flex h-11 items-center justify-center rounded-xl bg-accent px-4 text-[12px] font-semibold text-accent-fg transition hover:bg-accent-hover"
            >
              Compare plans
            </Link>
            <button
              type="button"
              onClick={() => setUpgradeModel(null)}
              className="mt-2 w-full rounded-lg py-2.5 text-[11px] text-muted transition hover:text-fg"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
