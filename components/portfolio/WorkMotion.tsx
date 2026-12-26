"use client";

import { useEffect, useRef } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Height in the window, from the top, that a followed line has reached. */
const tip = 0.62;

/**
 * The portfolio's one scroll loop. `[data-reveal]` appears once when it comes
 * into view; `[data-rise]` gets `--in` (0 to 1) while it scrolls in, damped so
 * pictures settle instead of snapping; a value sets how much of the window
 * that takes. `[data-draw]` follows the reader down instead, so its line ends
 * at `tip` of the window. Without this script every page is complete.
 */
export default function WorkMotion() {
  const marker = useRef<HTMLElement>(null);

  useEffect(() => {
    const main = marker.current?.closest<HTMLElement>("main");
    if (!main) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shares = new WeakMap<HTMLElement, number>();
    let frame = 0;
    let last = 0;
    let lastY = window.scrollY;

    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
          entry.target.setAttribute("data-in", "");
          seen.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -6% 0px" },
    );
    /** Filters and refreshes replace elements, so they are looked up again. */
    function collect() {
      main!
        .querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])")
        .forEach((element) => {
          if (element.getBoundingClientRect().top < innerHeight) element.setAttribute("data-in", "");
          else seen.observe(element);
        });
      wake();
    }

    function tick(now: number) {
      const ease = still.matches ? 1 : 1 - Math.exp(-Math.min(64, now - last || 16) / 120);
      last = now;
      const risers = Array.from(main!.querySelectorAll<HTMLElement>("[data-rise], [data-draw]"));
      // Read every position first, then write, so nothing is laid out twice.
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 80;
      const goals = risers.map((element) => {
        if (still.matches || atEnd) return 1;
        const { top, height } = element.getBoundingClientRect();
        if (element.hasAttribute("data-draw")) return clamp((innerHeight * tip - top) / (height || 1));
        return clamp((innerHeight - top) / (innerHeight * (Number(element.dataset.rise) || 0.62)));
      });
      let moving = false;
      risers.forEach((element, index) => {
        const from = shares.get(element) ?? goals[index];
        // Once a picture has arrived it stays, so scrolling back is calm.
        const goal = Math.max(goals[index], from);
        const next = Math.abs(goal - from) < 0.002 ? goal : from + (goal - from) * ease;
        if (next !== goal) moving = true;
        if (shares.get(element) === next) return;
        shares.set(element, next);
        element.style.setProperty("--in", next.toFixed(4));
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    }
    function wake() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function onScroll() {
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) {
        main!.toggleAttribute("data-down", y > lastY && y > 80);
        lastY = y;
      }
      wake();
    }

    const changes = new MutationObserver(collect);
    changes.observe(main, { childList: true, subtree: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", wake);
    still.addEventListener("change", wake);
    collect();
    main.setAttribute("data-motion", "");

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      changes.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", wake);
      still.removeEventListener("change", wake);
    };
  }, []);

  return <i ref={marker} hidden />;
}
