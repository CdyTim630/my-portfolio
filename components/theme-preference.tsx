"use client";

import { useCallback, useSyncExternalStore } from "react";

export type Theme = "light" | "color" | "dark";
/** The personal site and the portfolio each remember their own choice. */
export type ThemeSite = "personal" | "portfolio";

const storageKeys: Record<ThemeSite, string> = {
  personal: "personal-theme-mode",
  portfolio: "home-theme-mode",
};
/** Choices made while storage is unavailable; they last until the page is left. */
const unsaved: Partial<Record<ThemeSite, Theme>> = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The visitor's own choice, or else what their system asks for. */
function readTheme(site: ThemeSite): Theme {
  let saved: string | null = unsaved[site] ?? null;
  try {
    saved ??= localStorage.getItem(storageKeys[site]);
  } catch {
    /* Storage can be disabled. */
  }
  if (saved === "light" || saved === "color" || saved === "dark") return saved;
  // Not every browser can say; light is the fallback.
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme(site: ThemeSite) {
  const mode = useSyncExternalStore<Theme>(subscribe, () => readTheme(site), () => "light");
  const choose = useCallback(
    (next: Theme) => {
      try {
        localStorage.setItem(storageKeys[site], next);
        delete unsaved[site];
      } catch {
        unsaved[site] = next;
      }
      listeners.forEach((listener) => listener());
    },
    [site],
  );
  return [mode, choose] as const;
}

/**
 * Sets the theme on the element around it while the page is still being read,
 * so a dark page never shows light first. Goes in as that element's first child,
 * and the element needs `suppressHydrationWarning`. Must agree with `readTheme`.
 */
export function ThemeScript({ site }: { site: ThemeSite }) {
  const html = `{const e=document.currentScript.parentElement;let t=null;try{t=localStorage.getItem("${storageKeys[site]}")}catch{}if(!["light","color","dark"].includes(t))t=window.matchMedia?.("(prefers-color-scheme: dark)").matches?"dark":"light";e.dataset.mode=t;e.style.colorScheme=t==="dark"?"dark":"light"}`;
  return (
    <script
      // Runs only from the server's page; React would warn about a live one it renders itself.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
