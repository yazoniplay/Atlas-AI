"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { safeNextPath } from "@/lib/utils";

type Mode = "signin" | "signup";

const MIN_PASSWORD = 8;

export function LoginForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [mode, setMode] = useState<Mode>(
    params.get("mode") === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(params.get("error"));
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [confirmSentTo, setConfirmSentTo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const callbackUrl = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function handleGoogle() {
    setError(null);
    setPending("google");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    // On success the browser navigates away; only errors land here.
    if (error) {
      setError(error.message);
      setPending(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (mode === "signup" && password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }

    setPending("email");
    const supabase = createClient();
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmed,
          password,
        });
        if (error) {
          setError(
            error.message === "Invalid login credentials"
              ? "That email and password don't match. Check them and try again."
              : error.message,
          );
          return;
        }
        // Full navigation so the proxy and server see the new session cookie.
        window.location.assign(next);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmed,
        password,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) {
        setError(error.message);
        return;
      }
      if (data.session) {
        window.location.assign(next);
      } else {
        // Email confirmation is enabled in Supabase.
        setConfirmSentTo(trimmed);
      }
    } catch {
      setError(
        "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setPending(null);
    }
  }

  if (confirmSentTo) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 grid size-11 place-items-center rounded-full bg-accent-soft text-accent-text">
          <MailCheck className="size-5" />
        </div>
        <h1 className="text-[26px] font-semibold tracking-[-0.025em]">
          Check your inbox
        </h1>
        <p className="mt-3 text-[15px] leading-[1.6] text-muted">
          We sent a confirmation link to{" "}
          <span className="text-fg">{confirmSentTo}</span>. Open it on this
          device to finish creating your account.
        </p>
        <Button
          variant="ghost"
          className="mt-6"
          onClick={() => {
            setConfirmSentTo(null);
            setMode("signin");
          }}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  const isSignup = mode === "signup";

  return (
    <div>
      <div className="text-center">
        <LogoMark className="mx-auto size-9" />
        <h1 className="mt-6 text-[26px] font-semibold leading-tight tracking-[-0.025em]">
          {isSignup ? "Create your Atlas account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          {isSignup
            ? "Zeus and Poseidon are free. No card needed."
            : "Sign in to pick up where you left off."}
        </p>
      </div>

      <Button
        variant="secondary"
        size="lg"
        className="mt-8 w-full"
        onClick={handleGoogle}
        loading={pending === "google"}
        disabled={pending !== null}
      >
        {pending !== "google" && <GoogleIcon />}
        Continue with Google
      </Button>

      <div
        className="my-5 flex items-center gap-3 text-[13px] text-subtle"
        aria-hidden="true"
      >
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-[13px] font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            className="h-11 w-full rounded-lg border border-line-strong bg-raised px-3 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-subtle focus:border-accent focus:ring-3 focus:ring-accent/20"
            placeholder="you@company.com"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-[13px] font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? MIN_PASSWORD : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              aria-describedby={isSignup ? "password-hint" : undefined}
              className="h-11 w-full rounded-lg border border-line-strong bg-raised pl-3 pr-11 text-[15px] outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-3 focus:ring-accent/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-subtle transition-colors hover:text-fg"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {isSignup && (
            <p id="password-hint" className="text-[12px] text-subtle">
              At least {MIN_PASSWORD} characters.
            </p>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2.5 text-[13px] text-danger"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={pending === "email"}
          disabled={pending !== null}
        >
          {isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[14px] text-muted">
        {isSignup ? "Already have an account?" : "New to Atlas?"}{" "}
        <button
          type="button"
          className="font-medium text-accent-text underline-offset-4 hover:underline"
          onClick={() => {
            setMode(isSignup ? "signin" : "signup");
            setError(null);
          }}
        >
          {isSignup ? "Sign in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
