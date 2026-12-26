"use client";

import { useEffect, useRef, useState } from "react";

export type Station = { id: string; title: string };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** A plain link does the work; this only spares long rides and corrects the landing. */
function visit(id: string, landed: () => void) {
  const section = document.getElementById(id);
  if (!section) return;
  const root = document.documentElement;
  const far = Math.abs(section.getBoundingClientRect().top) > innerHeight * 4;
  if (far) {
    root.style.scrollBehavior = "auto";
    setTimeout(() => (root.style.scrollBehavior = ""), 60);
  }
  // Photos that load on the way change the height of the page above the section.
  const settle = () => {
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const off = Math.abs(section.getBoundingClientRect().top - margin - padding);
    const atEnd = window.scrollY + innerHeight >= root.scrollHeight - 2;
    if (off > 4 && !atEnd) section.scrollIntoView({ behavior: "instant" });
  };
  const stop = () => {
    window.removeEventListener("scrollend", settle);
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"])
      window.removeEventListener(type, stop);
    timers.forEach(clearTimeout);
    landed();
  };
  const timers = [150, 400, 800, 1500].map((delay) => setTimeout(() => far && settle(), delay));
  timers.push(setTimeout(stop, far ? 1700 : 1400));
  window.addEventListener("scrollend", settle);
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"])
    window.addEventListener(type, stop, { passive: true });
}

/**
 * The article as a route: one stop per section, and a line that reaches a stop
 * when its section is being read. It stands beside the text on a wide screen;
 * on a small one it is a thin line under the navigation and a list on request.
 */
export default function ReadingRoute({ stations }: { stations: Station[] }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  /** The stop a reader asked for: it stays lit until they read on from there. */
  const heldRef = useRef<{ index: number; y: number | null } | null>(null);
  const atRef = useRef({ map: 0, bar: 0 });
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const lane = laneRef.current!;
    const map = mapRef.current!;
    const bar = barRef.current!;
    const layout = lane.parentElement!;
    const main = lane.closest<HTMLElement>("main")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const [line, traveller] = Array.from(map.querySelectorAll<HTMLElement>(":scope > i"));
    const barLine = bar.querySelector<HTMLElement>("i")!;

    /** Pairs of page height and position along the route: map px and share of the bar. */
    let points: { y: number; map: number; bar: number }[] = [];
    let end = 0;
    // Kept outside, so a refreshed page goes on from where the line was.
    const at = atRef.current;
    let frame = 0;
    let last = 0;
    let lastY = window.scrollY;

    function measure() {
      // Looked up each time: a refreshed page may have replaced the elements.
      const box = layout.getBoundingClientRect();
      const items = Array.from(map.querySelectorAll<HTMLElement>("li"));
      const top = map.getBoundingClientRect().top - map.scrollTop;
      const width = bar.offsetWidth;
      const inset = 22;
      end = box.bottom + window.scrollY;
      points = items.map((item, index) => {
        const section = document.getElementById(item.dataset.for!);
        return {
          // Reading starts at the first stop, wherever that is on the screen.
          y: Math.min(
            (section ?? layout).getBoundingClientRect().top + window.scrollY,
            index ? Infinity : innerHeight * 0.4,
          ),
          map: item.getBoundingClientRect().top - top + 14,
          bar: (inset + ((width - inset * 2) * index) / Math.max(1, items.length - 1)) / (width || 1),
        };
      });
      const start = points[0]?.y ?? 0;
      points.unshift({ y: start - 240, map: 0, bar: 0 });
      points.push({ y: end, map: 0, bar: 1 });
      wake();
    }

    function target() {
      const room = document.documentElement.scrollHeight - innerHeight;
      // The eye rests at 40% of the window, and gets to the end when the page does.
      const ending = clamp((window.scrollY - (room - innerHeight * 0.6)) / (innerHeight * 0.6));
      const pen = window.scrollY + innerHeight * (0.4 + 0.6 * ending);
      const held = heldRef.current;
      if (held && held.index < points.length - 3) return { ...points[held.index + 1], pen: 0 };
      // The last stretch runs from the list down to the end of the lane, however long that is.
      // On a small screen the lane has no box, and the list is all there is.
      points[points.length - 1].map = lane.getClientRects().length
        ? lane.getBoundingClientRect().bottom - map.getBoundingClientRect().top
        : map.offsetHeight;
      const next = points.findIndex((point) => point.y > pen);
      if (next === -1) return { ...points[points.length - 1], pen };
      if (next === 0) return { ...points[0], pen };
      const from = points[next - 1];
      const to = points[next];
      const share = (pen - from.y) / (to.y - from.y);
      // Between two stops the dot rests on the first or clear of both, never half over one.
      const between = next > 1 && next < points.length - 1;
      const along = !between ? share : share < 0.1 ? 0 : 0.36 + (share - 0.1) * 0.31;
      return {
        map: from.map + (to.map - from.map) * along,
        bar: from.bar + (to.bar - from.bar) * share,
        pen,
      };
    }

    function tick(now: number) {
      const step = Math.min(64, now - last || 16);
      last = now;
      const goal = target();
      const ease = still.matches ? 1 : 1 - Math.exp(-step / 130);
      at.map += (goal.map - at.map) * ease;
      at.bar += (goal.bar - at.bar) * ease;
      const settled =
        Math.abs(goal.map - at.map) < 0.3 && Math.abs(goal.bar - at.bar) < 0.0005;
      if (settled) Object.assign(at, { map: goal.map, bar: goal.bar });
      const height = map.offsetHeight || 1;
      line.style.transform = `scaleY(${at.map / height})`;
      traveller.style.transform = `translateY(${at.map}px)`;
      barLine.style.transform = `scaleX(${at.bar})`;
      // The first and last points are the ends of the line, not stops.
      const passed = points.slice(1, -1).filter((point) => at.map >= point.map - 1).length;
      setCurrent(Math.max(0, passed - 1));
      layout.toggleAttribute("data-arrived", goal.pen >= end - 2);
      frame = settled ? 0 : requestAnimationFrame(tick);
    }
    function wake() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function onScroll() {
      const y = window.scrollY;
      const held = heldRef.current;
      if (held && held.y !== null && Math.abs(y - held.y) > 40) heldRef.current = null;
      if (Math.abs(y - lastY) > 6) {
        main.toggleAttribute("data-down", y > lastY && y > 80);
        lastY = y;
      }
      main.toggleAttribute("data-reading", y > 260 && y + innerHeight * 0.7 < end);
      // The button would lie on top of the next article.
      main.toggleAttribute("data-leaving", y + innerHeight > end);
      wake();
    }

    // Photos change the height of the page as they load.
    const resize = new ResizeObserver(measure);
    resize.observe(layout);
    window.addEventListener("scroll", onScroll, { passive: true });
    still.addEventListener("change", wake);

    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute("data-in", "");
          seen.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    main.querySelectorAll("[data-reveal]").forEach((element) => {
      if (element.getBoundingClientRect().top < innerHeight) element.setAttribute("data-in", "");
      seen.observe(element);
    });
    main.setAttribute("data-motion", "");
    measure();
    onScroll();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener("scroll", onScroll);
      still.removeEventListener("change", wake);
    };
  }, [stations]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!mapRef.current?.contains(target) && !toggleRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div ref={laneRef} className="bl-lane">
        <nav ref={mapRef} id="article-route" className="bl-map" aria-label="文章段落" data-open={open ? "" : undefined}>
          <i className="bl-line" aria-hidden="true" />
          <i className="bl-traveller" aria-hidden="true" />
          <ol style={{ "--stops": stations.length } as React.CSSProperties}>
            {stations.map((station, index) => (
              <li
                key={station.id}
                data-for={station.id}
                data-state={index < current ? "passed" : index === current ? "current" : undefined}
              >
                <a
                  href={`#${station.id}`}
                  aria-current={index === current ? "location" : undefined}
                  onClick={() => {
                    const held = { index, y: null as number | null };
                    heldRef.current = held;
                    setOpen(false);
                    visit(station.id, () => (held.y = window.scrollY));
                  }}
                >
                  <span>{station.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div ref={barRef} className="bl-bar" aria-hidden="true">
        <i />
        {stations.map((station, index) => (
          <span
            key={station.id}
            data-passed={index <= current ? "" : undefined}
            style={{ "--at": index / Math.max(1, stations.length - 1) } as React.CSSProperties}
          />
        ))}
      </div>
      <button
        ref={toggleRef}
        type="button"
        className="bl-pill"
        aria-expanded={open}
        aria-controls="article-route"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sr-only">文章段落，目前在 </span>
        <span>{stations[current]?.title}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 15 6-6 6 6" />
        </svg>
      </button>
    </>
  );
}
