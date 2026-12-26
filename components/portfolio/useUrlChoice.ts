"use client";
import { useSyncExternalStore } from "react";

const changed = "wk:choice";
function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("popstate", notify);
  };
}

/** A filter kept in the address, so it is still set after opening a project and going back. */
export default function useUrlChoice<T extends string>(name: string, choices: readonly T[], fallback: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
  function choose(next: T) {
    const url = new URL(window.location.href);
    if (next === fallback) url.searchParams.delete(name);
    else url.searchParams.set(name, next);
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(changed));
  }
  return [choices.find((choice) => choice === value) ?? fallback, choose] as const;
}
