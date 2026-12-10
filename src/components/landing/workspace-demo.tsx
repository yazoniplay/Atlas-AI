"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, ChevronDown, PanelLeft, SquarePen } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { Markdown } from "@/components/chat/markdown";
import { MODELS, MODEL_ORDER, type ModelId } from "@/config/models";
import { cn } from "@/lib/utils";

/**
 * A faithful, self-contained replica of the Atlas workspace for the landing
 * page. Visitors switch models and watch that model's answer stream in. The
 * replies are written to show each model's character; nothing is sent to a
 * real model.
 */

const PROMPT = "Find customers who ordered twice within 30 days. We're on Postgres.";

const SQL = "```sql\nselect distinct customer_id\nfrom (\n  select customer_id,\n         created_at - lag(created_at) over (\n           partition by customer_id order by created_at\n         ) as gap\n  from orders\n) o\nwhere gap <= interval '30 days';\n```";

const REPLIES: Record<ModelId, string> = {
  prime: `Compare each order with the same customer's previous order. A window function does that in one pass:

${SQL}

**Why \`lag\` instead of a self-join:** each order is checked only against the one before it, so the work grows linearly with the table instead of with every pair of orders.

**Make it fast:** add an index on \`orders (customer_id, created_at)\`. Postgres can then read each customer's orders already sorted.

**Edge case:** two orders with the same timestamp produce a gap of zero, which still counts as a repeat purchase. Exclude them with \`gap > interval '0'\` if that's not what you want.`,
  titan: `Compare each order with the customer's previous one using \`lag\`:

${SQL}

An index on \`orders (customer_id, created_at)\` keeps this quick on large tables.`,
  zeus: `Use \`lag\` to compare each order with the one before it:

${SQL}`,
  poseidon: `${SQL}

Returns each matching customer once.`,
};

const HISTORY = ["Repeat customers query", "Launch email, second draft", "Explain vector clocks", "Lisbon trip budget"];

/** Model-picker metadata shown in the demo's menu. */
const PICKER_NOTE: Record<ModelId, string> = {
  prime: "Most thorough",
  titan: "Strong all-rounder",
  zeus: "Fast, free",
  poseidon: "Fastest, free",
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function WorkspaceDemo() {
  const [modelId, setModelId] = useState<ModelId>("prime");
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const reply = REPLIES[modelId];
  const streaming = started && shown < reply.length;

  const play = useCallback((id: ModelId) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    const full = REPLIES[id];
    if (prefersReducedMotion()) {
      setShown(full.length);
      return;
    }
    setShown(0);
    // Stream in small word-sized chunks, like the real workspace.
    timerRef.current = window.setInterval(() => {
      setShown((current) => {
        const next = Math.min(full.length, current + 3 + Math.floor(Math.random() * 6));
        if (next >= full.length && timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return next;
      });
    }, 24);
  }, []);

  // Start streaming the first time the demo scrolls into view.
  useEffect(() => {
    const node = frameRef.current;
    if (!node || started) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          play("prime");
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [play, started]);

  // Keep the newest streamed text in view, as the real workspace does.
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [shown, modelId]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  function choose(id: ModelId) {
    setPickerOpen(false);
    setModelId(id);
    setStarted(true);
    play(id);
  }

  const visible = started ? reply.slice(0, shown) : "";
  // Close any half-streamed code fence so the partial reply renders cleanly.
  const renderable = (visible.match(/```/g)?.length ?? 0) % 2 === 1 ? visible + "\n```" : visible;

  return (
    <div ref={frameRef} className="atlas-motion-page">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <p id="demo-models-label" className="text-[14px] text-muted">
          Same question, each model:
        </p>
        <div
          role="radiogroup"
          aria-labelledby="demo-models-label"
          className="inline-flex rounded-lg border border-line bg-surface p-0.5"
        >
          {MODEL_ORDER.map((id) => {
            const active = id === modelId;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => choose(id)}
                className={cn(
                  "h-8 rounded-md px-3.5 text-[13px] font-medium transition-colors",
                  active ? "bg-raised text-fg shadow-sm ring-1 ring-line-strong" : "text-muted hover:text-fg",
                )}
              >
                {MODELS[id].name}
              </button>
            );
          })}
        </div>
      </div>
    <div className="atlas-demo-frame overflow-hidden rounded-[14px] border border-line-strong bg-bg shadow-frame">
      <div className="flex h-[540px] sm:h-[560px]">
        {/* Sidebar */}
        <aside className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-surface md:flex" aria-hidden="true">
          <div className="flex h-12 items-center justify-between px-3.5">
            <LogoMark className="size-5 text-fg" />
            <span className="flex gap-0.5 text-subtle">
              <span className="grid size-7 place-items-center"><SquarePen className="size-4" /></span>
              <span className="grid size-7 place-items-center"><PanelLeft className="size-4" /></span>
            </span>
          </div>
          <p className="px-4 pb-1.5 pt-3 text-[12px] text-subtle">Today</p>
          <ul className="px-2">
            {HISTORY.map((title, index) => (
              <li
                key={title}
                className={cn(
                  "truncate rounded-md px-2.5 py-[7px] text-[13px]",
                  index === 0 ? "bg-hover text-fg" : "text-muted",
                )}
              >
                {title}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2.5 border-t border-line px-3.5 py-3">
            <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent-text">M</span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] text-fg">Maya Lindqvist</span>
              <span className="block text-[12px] text-subtle">Atlas Insight</span>
            </span>
          </div>
        </aside>

        {/* Conversation */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-12 shrink-0 items-center border-b border-line px-5 text-[13px] text-muted">
            Repeat customers query
          </div>

          <div ref={threadRef} className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-8">
            <div className="mx-auto max-w-[620px] space-y-6 py-6">
              <div className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl bg-hover px-4 py-2.5 text-[14px] leading-relaxed text-fg">
                  {PROMPT}
                </p>
              </div>
              {started && (
                <div className="flex gap-3">
                  <LogoMark className="mt-0.5 size-5 shrink-0 text-fg" />
                  <div className="min-w-0 flex-1">
                    <Markdown content={renderable} className="text-[14px] [&_pre]:text-[12px]" />
                    {streaming && (
                      <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-blink bg-accent" />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Composer */}
          <div className="shrink-0 px-4 pb-4 sm:px-8">
            <div className="mx-auto max-w-[620px] rounded-xl border border-line-strong bg-raised">
              <p className="px-4 pb-2 pt-3.5 text-[14px] text-subtle">Reply to Atlas</p>
              <div className="flex items-center justify-between px-2.5 pb-2.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setPickerOpen((open) => !open)}
                    aria-haspopup="listbox"
                    aria-expanded={pickerOpen}
                    aria-label={`Model: ${MODELS[modelId].name}. Change model`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-fg transition-colors hover:bg-hover"
                  >
                    {MODELS[modelId].name}
                    <ChevronDown className="size-3.5 text-subtle" />
                  </button>
                  {pickerOpen && (
                    <ul
                      role="listbox"
                      aria-label="Choose a model"
                      className="absolute bottom-10 left-0 z-10 w-60 animate-pop rounded-lg border border-line-strong bg-raised p-1 shadow-menu"
                    >
                      {MODEL_ORDER.map((id) => (
                        <li key={id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={id === modelId}
                            onClick={() => choose(id)}
                            className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left hover:bg-hover"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-medium text-fg">{MODELS[id].name}</span>
                              <span className="block text-[12px] text-subtle">{PICKER_NOTE[id]}</span>
                            </span>
                            {id === modelId && <Check className="size-4 text-accent-text" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-fg opacity-40" aria-hidden="true">
                  <ArrowUp className="size-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
