import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteConfig } from "@/config/site";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="atlas-motion-page flex min-h-dvh flex-col">
      <header className="flex h-14 items-center justify-between px-5 sm:px-8">
        <Wordmark />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-[8vh] sm:pt-[12vh]">
        <div className="atlas-stagger w-full max-w-[360px]">
          {/* The form reads ?next, ?mode and ?error, which are request-time values. */}
          <Suspense fallback={<div className="h-[460px]" aria-hidden="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </main>
      <footer className="px-5 pb-6 text-center text-[12px] text-subtle">
        Atlas AI by {siteConfig.company}
      </footer>
    </div>
  );
}
