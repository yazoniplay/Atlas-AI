import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Wordmark />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm animate-rise">
          {/* The form reads ?next and ?error, which are request-time values. */}
          <Suspense fallback={<div className="h-[420px]" aria-hidden="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
