"use client";

import { useEffect, useSyncExternalStore } from "react";

/** The two front pages that lead to the project pages. */
export type EntryPage = "home" | "portfolio";

const storageKey = "entry-page";
/** Lasts until the page is left, for when storage is unavailable. */
let latest: EntryPage | null = null;

/** Rendered by a front page, so the project pages know where the visitor came from. */
export function RememberEntry({ page }: { page: EntryPage }) {
  useEffect(() => {
    latest = page;
    try {
      sessionStorage.setItem(storageKey, page);
    } catch {
      /* Storage can be disabled. */
    }
  }, [page]);
  return null;
}

function readEntry(): EntryPage {
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(storageKey);
  } catch {
    /* Storage can be disabled. */
  }
  saved ??= latest;
  if (saved === "home" || saved === "portfolio") return saved;
  // A link opened in a new tab starts without a memory, but still says who sent it.
  return document.referrer === `${location.origin}/` ? "home" : "portfolio";
}

const subscribe = () => () => {};

/** The front page seen last in this tab; the portfolio for anyone who arrived directly. */
export function useEntryPage(): EntryPage {
  return useSyncExternalStore<EntryPage>(subscribe, readEntry, () => "portfolio");
}
