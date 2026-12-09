"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BrainCircuit,
  Check,
  ChevronRight,
  Gauge,
  Layers3,
  Paperclip,
  Plus,
  Sparkles,
  Zap,
} from "lucide-react";
import { Wordmark } from "@/components/brand";

type ModelKey = "prime" | "titan" | "zeus" | "poseidon";

type DemoModel = {
  id: ModelKey;
  name: string;
  access: "PRO" | "FREE";
  role: string;
  shortRole: string;
  color: string;
  badge: string;
  speed: string;
  speedLabel: string;
  response: string[];
  tagline: string;
  bestFor: string;
  icon: typeof BrainCircuit;
};

const models: DemoModel[] = [
  {
    id: "prime",
    name: "Prime",
    access: "PRO",
    role: "Deep reasoning",
    shortRole: "Architecture",
    color: "text-violet-700",
    badge: "border-violet-200 bg-violet-50 text-violet-700",
    speed: "DEEP",
    speedLabel: "Reasoning profile",
    response: [
      "I would structure this as a modular system with clear boundaries:",
      "Separate identity, conversations, billing and inference into independent modules. Keep the first release as a modular monolith; split services only when traffic or team ownership demands it.",
      "Put a provider adapter behind one server-side interface. That keeps model routing, retries and usage accounting out of the UI.",
      "Persist messages before streaming, then reconcile token usage after completion. Add idempotency around quota reservations so retries cannot double-charge.",
    ],
    tagline: "Deep reasoning & complex architecture.",
    bestFor: "Hard coding, multi-step logic and heavy analysis.",
    icon: BrainCircuit,
  },
  {
    id: "titan",
    name: "Titan",
    access: "PRO",
    role: "Heavy work",
    shortRole: "Long-form work",
    color: "text-blue-700",
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    speed: "BALANCED",
    speedLabel: "Work profile",
    response: [
      "Here is the practical route: ship one reliable end-to-end workflow before expanding the feature set.",
      "Start with authentication, a streaming chat route and saved conversation history. Next, add model entitlements, usage limits and clear error states. Finish with observability so you can see latency, failures and spend per model.",
      "Keep the model map in one config file. You will be able to change the underlying provider without rewriting the workspace.",
    ],
    tagline: "Your daily driver for real work.",
    bestFor: "Long-form writing, deep research and nuanced synthesis.",
    icon: Layers3,
  },
  {
    id: "zeus",
    name: "Zeus",
    access: "FREE",
    role: "Fast & smart",
    shortRole: "Everyday thinking",
    color: "text-cyan-700",
    badge: "border-cyan-200 bg-cyan-50 text-cyan-800",
    speed: "QUICK",
    speedLabel: "Balanced profile",
    response: [
      "Build the smallest useful loop first:",
      "1. Sign in and create a conversation.",
      "2. Stream a response and save it to history.",
      "3. Add quotas, retries and useful error messages.",
      "That gives you a real product to improve instead of four unfinished systems.",
    ],
    tagline: "Quick, capable, everyday intelligence.",
    bestFor: "Brainstorming, drafting and rapid problem-solving.",
    icon: Zap,
  },
  {
    id: "poseidon",
    name: "Poseidon",
    access: "FREE",
    role: "Instant answers",
    shortRole: "Quick answers",
    color: "text-slate-700",
    badge: "border-slate-200 bg-slate-100 text-slate-700",
    speed: "0.4s*",
    speedLabel: "Illustrative demo",
    response: [
      "Start with a working chat loop: sign in, send, stream and save. Add usage limits before adding more features.",
    ],
    tagline: "Light, instant, zero-latency replies.",
    bestFor: "Quick lookups, translations and rapid summaries.",
    icon: Gauge,
  },
];

const samplePrompt = "Help me design a scalable AI chat app.";

function ModelPreview() {
  const [activeModel, setActiveModel] = useState<ModelKey>("zeus");
  const [draft, setDraft] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState(samplePrompt);
  const model = models.find((item) => item.id === activeModel) ?? models[2];

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    setSubmittedPrompt(value);
    setDraft("");
  }

  return (
    <section
      aria-label="Interactive Atlas model preview"
      className="overflow-hidden rounded-[22px] border border-[#E4E4E7] bg-white shadow-[0_28px_90px_-42px_rgba(9,9,11,0.28),0_8px_24px_-16px_rgba(9,9,11,0.18)]"
    >
      <div className="flex items-center justify-between border-b border-[#E4E4E7] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-[#09090B] text-white">
            <Sparkles className="size-3.5" />
          </span>
          <div>
            <p className="text-[12px] font-semibold tracking-[-.02em] text-[#09090B]">Atlas workspace</p>
            <p className="text-[10px] text-[#71717A]">Interactive model preview</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-wide text-emerald-700">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Sample chat
        </span>
      </div>

      <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] p-2.5 sm:p-3">
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#E4E4E7] bg-white p-1">
          {models.map((item) => {
            const active = item.id === activeModel;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModel(item.id)}
                aria-pressed={active}
                className={
                  "relative min-w-0 rounded-lg px-1.5 py-2 text-center transition-colors duration-150 sm:px-2 " +
                  (active ? "bg-[#09090B] text-white shadow-sm" : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B]")
                }
              >
                <span className="block text-[11px] font-semibold tracking-[-.02em] sm:text-[12px]">{item.name}</span>
                <span className={"mt-0.5 block truncate font-mono text-[7px] uppercase tracking-[.08em] sm:text-[8px] " + (active ? "text-white/65" : "text-[#A1A1AA]")}>
                  {item.access} · {item.shortRole}
                </span>
                {active && (
                  <motion.span
                    layoutId="active-model-tab"
                    className="absolute inset-0 -z-0 rounded-lg bg-[#09090B]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-[315px] px-4 py-4 sm:min-h-[332px] sm:px-6 sm:py-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="font-mono text-[9px] uppercase tracking-[.13em] text-[#A1A1AA]">New conversation</span>
          <span className={"rounded-md border px-2 py-1 font-mono text-[9px] tracking-wide " + model.badge}>
            {model.name.toUpperCase()} · {model.access}
          </span>
        </div>

        <div className="ml-auto mb-4 max-w-[88%] rounded-2xl rounded-br-md bg-[#F4F4F5] px-3.5 py-3 text-[11px] leading-5 text-[#27272A] sm:max-w-[82%] sm:text-[12px]">
          {submittedPrompt}
        </div>

        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-[#09090B] text-white">
            <Sparkles className="size-3" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#18181B]">Atlas</span>
              <span className="font-mono text-[9px] text-[#A1A1AA]">{model.name} · {model.role}</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 7, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
                transition={{ type: "spring", stiffness: 340, damping: 30, mass: 0.7 }}
                className="space-y-2.5 text-[11px] leading-[1.75] text-[#52525B] sm:text-[12px]"
              >
                {model.response.map((paragraph, index) => (
                  <p key={index} className={index === 0 ? "font-medium text-[#18181B]" : ""}>{paragraph}</p>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-3 sm:p-4">
        <form onSubmit={submitDemo} className="rounded-xl border border-[#D4D4D8] bg-white p-2 shadow-[0_3px_12px_-8px_rgba(9,9,11,0.24)] transition focus-within:border-[#93B4F5] focus-within:ring-4 focus-within:ring-blue-500/10">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={2}
            placeholder="Ask Atlas anything…"
            aria-label="Try a prompt in the model preview"
            className="min-h-[52px] w-full resize-none border-0 bg-transparent px-2 py-1.5 text-[11px] leading-5 text-[#18181B] outline-none placeholder:text-[#A1A1AA] focus:ring-0 sm:text-[12px]"
          />
          <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
            <div className="flex items-center gap-1.5 text-[#A1A1AA]">
              <span title="Attachments are available in the full workspace" className="grid size-7 place-items-center rounded-md"><Paperclip className="size-3.5" /></span>
              <span title="Image input" className="grid size-7 place-items-center rounded-md"><Plus className="size-3.5" /></span>
              <button
                type="button"
                onClick={() => setDraft("Design a secure, scalable AI chat architecture.")}
                className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-md border border-[#E4E4E7] px-2.5 font-mono text-[9px] font-medium text-[#52525B] transition hover:border-[#2563EB]/40 hover:bg-blue-50 hover:text-[#2563EB]"
              >
                <Sparkles className="size-3" /> Try a prompt
              </button>
            </div>
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Preview prompt"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#2563EB] text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </form>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[8px] uppercase tracking-[.08em] text-[#A1A1AA]">
          <span>Sample responses · switch models above</span>
          <span>{model.speed} · {model.speedLabel}</span>
        </div>
      </div>
    </section>
  );
}

function Pantheon() {
  return (
    <section id="models" className="mx-auto max-w-[1320px] px-5 pb-20 pt-6 sm:px-8 lg:px-10 lg:pb-24">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[.2em] text-[#2563EB]">One workspace · four ways to think</p>
          <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-.045em] text-[#09090B] sm:text-[34px]">Meet the Pantheon.</h2>
        </div>
        <p className="max-w-[360px] text-[11px] leading-5 text-[#71717A]">Pick the right balance of depth and speed. Change models without leaving the conversation.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {models.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.18 }}
              transition={{ delay: index * 0.055, duration: 0.35 }}
              whileHover={{ y: -3, transition: { duration: 0.16 } }}
              className="group flex min-h-[220px] flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-[0_8px_28px_-24px_rgba(9,9,11,0.24)] transition-shadow hover:shadow-[0_20px_40px_-28px_rgba(9,9,11,0.32)]"
            >
              <div className="flex items-start justify-between gap-4">
                <span className={"grid size-10 place-items-center rounded-xl border " + item.badge}>
                  <Icon className="size-[18px]" />
                </span>
                <span className={"rounded-md border px-2 py-1 font-mono text-[8px] font-semibold tracking-[.12em] " + item.badge}>
                  {item.access}
                </span>
              </div>
              <div className="mt-5">
                <h3 className="text-[18px] font-semibold tracking-[-.035em] text-[#09090B]">{item.name}</h3>
                <p className="mt-1.5 text-[12px] font-medium leading-5 text-[#27272A]">{item.tagline}</p>
                <p className="mt-3 text-[11px] leading-5 text-[#71717A]">Best for {item.bestFor.toLowerCase()}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  document.getElementById("model-preview")?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[10px] font-semibold text-[#52525B] transition group-hover:text-[#2563EB]"
              >
                Explore {item.name} <ArrowUpRight className="size-3.5" />
              </button>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

export default function AtlasLanding() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[#FAFAFA] text-[#09090B]">
      <header className="sticky top-0 z-30 h-16 border-b border-[#E4E4E7]/90 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Wordmark className="[&>span:first-child]:border-[#E4E4E7] [&>span:first-child]:bg-white [&>span:first-child]:text-[#2563EB]" />
          <nav className="hidden items-center gap-8 text-[11px] font-medium text-[#71717A] md:flex">
            <Link href="#models" className="transition hover:text-[#09090B]">Models</Link>
            <Link href="/pricing" className="transition hover:text-[#09090B]">Pricing</Link>
            <Link href="#preview" className="transition hover:text-[#09090B]">Workspace</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden h-9 items-center rounded-lg px-3 text-[11px] font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#09090B] sm:inline-flex">Sign in</Link>
            <Link href="/login?mode=signup" className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#09090B] px-3.5 text-[11px] font-semibold text-white transition hover:bg-[#27272A]">
              Open Atlas <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1320px] items-center gap-8 px-5 pb-12 pt-8 sm:px-8 sm:pt-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-10 lg:px-10 lg:pb-14 lg:pt-9">
        <div className="max-w-[570px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DCE7FA] bg-[#EFF6FF] px-3 py-1.5 font-mono text-[8px] font-semibold tracking-[.12em] text-[#1D4ED8] sm:text-[9px]">
            <span className="size-1.5 rounded-full bg-[#2563EB]" />
            4 MODELS <span className="text-[#93B4F5]">•</span> 1 WORKSPACE <span className="text-[#93B4F5]">•</span> ZERO TAB SWITCHING
          </div>
          <h1 className="max-w-[590px] text-[42px] font-semibold leading-[1.02] tracking-[-.055em] text-[#09090B] sm:text-[52px] lg:text-[56px]">
            Four specialized AI brains. One focused workspace.
          </h1>
          <p className="mt-5 max-w-[520px] text-[13px] leading-[1.8] text-[#52525B] sm:text-[14px]">
            Stop paying for multiple AI subscriptions. Switch seamlessly between Prime, Titan, Zeus, and Poseidon mid-conversation to match the exact speed and intelligence your work demands.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <Link href="/login?mode=signup" className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-[12px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(37,99,235,0.9)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">
              Start chatting free <ArrowRight className="size-4" />
            </Link>
            <Link href="#models" className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-4 text-[11px] font-semibold text-[#27272A] transition hover:border-[#A1A1AA] hover:bg-[#F4F4F5]">
              Compare models <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-[#71717A]">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-[#2563EB]" /> No credit card required</span>
            <span className="text-[#D4D4D8]">•</span>
            <span>Instant access to Zeus &amp; Poseidon</span>
          </div>
          <div className="mt-7 flex items-center gap-3 border-t border-[#E4E4E7] pt-4">
            <div className="flex -space-x-1.5">
              <span className="grid size-6 place-items-center rounded-full border-2 border-[#FAFAFA] bg-[#09090B] text-white"><BrainCircuit className="size-3" /></span>
              <span className="grid size-6 place-items-center rounded-full border-2 border-[#FAFAFA] bg-[#2563EB] text-white"><Layers3 className="size-3" /></span>
              <span className="grid size-6 place-items-center rounded-full border-2 border-[#FAFAFA] bg-[#0E7490] text-white"><Zap className="size-3" /></span>
            </div>
            <p className="text-[10px] leading-5 text-[#71717A]">One account. One conversation history. Four model profiles.</p>
          </div>
        </div>

        <div id="model-preview" className="min-w-0 scroll-mt-24">
          <ModelPreview />
          <p className="mt-2 px-1 text-right font-mono text-[8px] text-[#A1A1AA]">*Preview timings are illustrative, not live latency measurements.</p>
        </div>
      </section>

      <div className="border-y border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3.5 sm:px-8 lg:px-10">
          <span className="font-mono text-[8px] font-semibold uppercase tracking-[.16em] text-[#A1A1AA]">Built for different kinds of thinking</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9px] font-medium text-[#71717A]">
            <span>DEEP REASONING</span><span className="text-[#D4D4D8]">/</span>
            <span>HEAVY WORK</span><span className="text-[#D4D4D8]">/</span>
            <span>EVERYDAY SPEED</span><span className="text-[#D4D4D8]">/</span>
            <span>INSTANT ANSWERS</span>
          </div>
        </div>
      </div>

      <Pantheon />

      <footer className="border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <Wordmark className="[&>span:first-child]:border-[#E4E4E7] [&>span:first-child]:bg-white [&>span:first-child]:text-[#2563EB]" />
          <p className="font-mono text-[9px] text-[#A1A1AA]">ATLAS AI · BY OPENMINDE AI</p>
          <div className="flex items-center gap-4 text-[10px] text-[#71717A]">
            <Link href="/pricing" className="hover:text-[#09090B]">Pricing</Link>
            <Link href="/login" className="hover:text-[#09090B]">Sign in</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
