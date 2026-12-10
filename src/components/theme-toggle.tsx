"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import {
  applyPreference,
  readPreference,
  resolveTheme,
  subscribeToSystemTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  // When following the device, re-apply if the OS theme changes.
  const unsubscribeSystem = subscribeToSystemTheme(() => {
    if (readPreference() === "system") applyPreference("system");
    callback();
  });
  return () => {
    listeners.delete(callback);
    unsubscribeSystem();
  };
}

function setPreference(preference: ThemePreference) {
  applyPreference(preference);
  listeners.forEach((listener) => listener());
}

export function useThemePreference() {
  const preference = useSyncExternalStore(subscribe, readPreference, () => "system" as const);
  const resolved = useSyncExternalStore<ResolvedTheme>(
    subscribe,
    () => resolveTheme(readPreference()),
    () => "light",
  );
  return { preference, resolved, setPreference };
}

/** Compact icon button for marketing headers: flips between light and dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, setPreference } = useThemePreference();
  const next: ResolvedTheme = resolved === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Use dark theme" : "Use light theme";

  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      aria-label={label}
      title={label}
      className={cn(
        "atlas-icon-button grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-fg",
        className,
      )}
    >
      {resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

const OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** Three-way control (System / Light / Dark) for the account menu. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { preference, setPreference } = useThemePreference();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn("grid grid-cols-3 gap-0.5 rounded-lg bg-hover p-0.5", className)}
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPreference(value)}
            className={cn(
              "flex h-7 items-center justify-center gap-1.5 rounded-md text-[12px] transition-colors",
              active ? "bg-raised text-fg shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
