"use client";

import { useEffect, useRef } from "react";
import {
  buildRoute,
  connectStops,
  createPace,
  lengthAtY,
  pointAtLength,
  type Route,
} from "@/lib/route-path";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Draws the page-long route and runs every scroll effect from one damped loop.
 * The page is complete without it: nothing is hidden until this has mounted.
 */
export default function HomeMotion() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const main = svg?.closest<HTMLElement>("main");
    if (!svg || !main) return;

    const all = (selector: string) =>
      Array.from(main.querySelectorAll<HTMLElement>(selector));
    const [track, line] = Array.from(svg.querySelectorAll("path"));
    const traveller = main.querySelector<SVGGElement>(".rh-traveller g")!;
    const hero = main.querySelector<HTMLElement>("[data-hero]");
    const heroSvg = main.querySelector<SVGSVGElement>("[data-hero-route]");
    const portrait = main.querySelector<HTMLElement>("[data-hero-portrait]");
    const statement = main.querySelector<HTMLElement>("[data-statement]");
    const words = statement?.children.length ?? 0;
    const cards = all("[data-card]");
    const ink = svg.querySelector("linearGradient")!;
    let stops: HTMLElement[] = [];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let route: Route | null = null;
    let pace: (y: number) => number = () => 0;
    let stopLengths: number[] = [];
    let topics: string[] = [];
    let scroll = window.scrollY;
    let drawn = 0;
    let frame = 0;
    let last = 0;
    // Where the cursor is over the hero, from -1 to 1, and the damped copy of it.
    const aim = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };

    function measure() {
      const box = main!.getBoundingClientRect();
      // Leaving the page takes it off screen first: there is nothing to measure.
      if (!box.height) return;
      const narrow = box.width < 860;
      const radius = narrow ? 16 : 28;

      // The route leaves the hero behind the portrait, so nothing has to line up by eye.
      let exit = { x: box.width / 2, y: 0 };
      if (heroSvg && portrait) {
        const frame = portrait.getBoundingClientRect();
        const { width: w, height: h } = frame;
        const start = box.right - frame.left + 20;
        const inset = w * 0.075;
        exit = {
          x: frame.left - box.left + w * 0.5,
          y: frame.bottom - box.top,
        };
        const heroRoute = buildRoute(
          [
            { x: start, y: h * 0.3 },
            { x: inset, y: h * 0.3 },
            { x: inset, y: h * 0.78 },
            { x: w * 0.5, y: h * 0.78 },
            { x: w * 0.5, y: h + 4 },
          ],
          radius,
        );
        heroSvg.querySelector("path")!.setAttribute("d", heroRoute.d);
        heroSvg.style.setProperty(
          "--length",
          String(Math.ceil(heroRoute.total)),
        );
      }

      // Looked up each time: a refreshed page may have replaced the elements.
      stops = all("[data-stop]");
      const points = stops.map((stop) => {
        if (stop.classList.contains("rh-anchor-entry")) {
          return { ...exit, lead: 0 };
        }
        const rect = stop.getBoundingClientRect();
        const middle = rect.top + rect.height / 2;
        return {
          x: rect.left - box.left + rect.width / 2,
          y: middle - box.top,
          lead: Number(stop.dataset.lead ?? 90),
        };
      });
      if (points.length < 2) return;
      const corners = connectStops(points);
      route = buildRoute(corners, radius);
      pace = createPace(route, corners, Math.min(210, innerHeight * 0.24));
      stopLengths = points.map((point) => lengthAtY(route!, point.y - 0.5));
      svg!.setAttribute("height", String(box.height));
      ink.setAttribute("y2", String(box.height));
      track.setAttribute("d", route.d);
      line.setAttribute("d", route.d);
      paintTopics(points.map(({ y }) => y), box.height);
      line.style.strokeDasharray = `${route.total} ${route.total}`;
      wake();
    }

    /** Each article's stretch of the line takes the colour of its topic. */
    function paintTopics(heights: number[], height: number) {
      topics = stops.map((stop) => stop.closest<HTMLElement>("[data-topic]")?.dataset.topic ?? "");
      // The way in already has the colour of the first stop.
      if (topics.length > 1) topics[0] ||= topics[1];
      const shades = topics.flatMap((topic, index) => {
        if (!index) return [];
        const from = heights[index - 1];
        const reach = heights[index] - from;
        return [0.35, 0.65].map((share, side) => [from + reach * share, topics[index - 1 + side]] as const);
      });
      ink.replaceChildren(
        ...shades.map(([y, topic]) => {
          const shade = document.createElementNS("http://www.w3.org/2000/svg", "stop");
          shade.setAttribute("offset", String(y / height));
          shade.style.stopColor = topic ? `var(--line-${topic}, var(--tone-${topic}))` : "var(--route)";
          return shade;
        }),
      );
    }

    function target() {
      if (!route) return 0;
      const room = document.documentElement.scrollHeight - innerHeight;
      // The pen rides at 62% of the window and catches up with the last stop.
      const ending = clamp(
        (window.scrollY - (room - innerHeight * 0.6)) / (innerHeight * 0.6),
      );
      const top = main!.getBoundingClientRect().top;
      return pace(innerHeight * (0.62 + 0.38 * ending) - top);
    }

    function paint() {
      if (route) {
        line.style.strokeDashoffset = String(route.total - drawn);
        const head = pointAtLength(route, drawn);
        traveller.setAttribute("transform", `translate(${head.x} ${head.y})`);
        traveller.style.opacity = drawn > 4 && drawn < route.total - 40 ? "1" : "0";
        // It changes colour halfway between two stops, with the line.
        const at = stopLengths.findIndex(
          (length, index) => drawn < (length + (stopLengths[index + 1] ?? Infinity)) / 2,
        );
        if (traveller.dataset.topic !== (topics[at] || undefined)) {
          if (topics[at]) traveller.dataset.topic = topics[at];
          else delete traveller.dataset.topic;
        }
        stops.forEach((stop, index) =>
          stop.toggleAttribute("data-reached", drawn >= stopLengths[index] - 2),
        );
      }
      if (still.matches) return;

      const height = innerHeight;
      if (hero)
        hero.style.setProperty(
          "--p",
          clamp(scroll / hero.offsetHeight).toFixed(4),
        );
      if (statement) {
        const rect = statement.getBoundingClientRect();
        const share = clamp(
          (height * 0.86 - rect.top) / (rect.height + height * 0.36),
        );
        statement.style.setProperty("--lit", (share * (words + 4)).toFixed(2));
      }
      cards.forEach((card, index) => {
        const own = card.getBoundingClientRect();
        card.style.setProperty(
          "--in",
          clamp((height - own.top) / (height * 0.6)).toFixed(4),
        );
        // Reaches 1 as the card settles into its place at the top of the window.
        const near = clamp((height * 0.45 - own.top) / (height * 0.28));
        card.style.setProperty("--near", near.toFixed(4));
        card.dataset.visit = near > 0.6 ? "on" : "off";
        const next = cards[index + 1];
        if (!next || !card.closest(".rh-projects") || !next.closest(".rh-projects")) return;
        const covered = clamp(
          (own.bottom - next.getBoundingClientRect().top) / own.height,
        );
        card.style.setProperty("--covered", covered.toFixed(4));
        if (covered > 0.1) card.dataset.visit = "off";
      });
      if (hero) {
        hero.style.setProperty("--mx", pointer.x.toFixed(4));
        hero.style.setProperty("--my", pointer.y.toFixed(4));
      }
    }

    function tick(now: number) {
      // A replaced stop measures as the page corner and would drag the line across the text.
      if (stops.some((stop) => !stop.isConnected)) measure();
      const step = Math.min(64, now - last || 16);
      last = now;
      const goal = target();
      const ease = still.matches ? 1 : 1 - Math.exp(-step / 130);
      drawn += (goal - drawn) * ease;
      scroll += (window.scrollY - scroll) * ease;
      pointer.x += (aim.x - pointer.x) * ease;
      pointer.y += (aim.y - pointer.y) * ease;
      const settled =
        Math.abs(goal - drawn) < 0.5 &&
        Math.abs(window.scrollY - scroll) < 0.5 &&
        Math.abs(aim.x - pointer.x) + Math.abs(aim.y - pointer.y) < 0.002;
      if (settled) {
        drawn = goal;
        scroll = window.scrollY;
      }
      paint();
      frame = settled ? 0 : requestAnimationFrame(tick);
    }
    function wake() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function onPointer(event: PointerEvent) {
      if (event.pointerType !== "mouse" || still.matches) return;
      aim.x = (event.clientX / innerWidth) * 2 - 1;
      aim.y = (event.clientY / innerHeight) * 2 - 1;
      wake();
    }

    const resize = new ResizeObserver(measure);
    resize.observe(main);
    // The theme button steps aside while reading down on small screens.
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) {
        main!.toggleAttribute("data-down", y > lastY && y > 80);
        lastY = y;
      }
      wake();
    }
    // Tabbing to a card that is buried in the stack brings that card back up.
    function onFocus(event: FocusEvent) {
      const link = event.target as HTMLElement;
      const index = cards.findIndex((card) => card.contains(link));
      if (index < 0 || !cards[index].closest(".rh-projects") || !link.matches(":focus-visible")) return;
      const list = cards[index].parentElement!;
      const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
      const above = cards.slice(0, index).reduce((sum, card) => sum + card.offsetHeight + gap, 0);
      window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY + above - 110 });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    main.addEventListener("focusin", onFocus);
    hero?.addEventListener("pointermove", onPointer, { passive: true });
    still.addEventListener("change", wake);

    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute("data-in", "");
          seen.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    all("[data-reveal]").forEach((element) => {
      // Anything already scrolled past must not wait for a second visit.
      if (element.getBoundingClientRect().top < innerHeight)
        element.setAttribute("data-in", "");
      seen.observe(element);
    });
    main.setAttribute("data-motion", "");

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener("scroll", onScroll);
      main.removeEventListener("focusin", onFocus);
      hero?.removeEventListener("pointermove", onPointer);
      still.removeEventListener("change", wake);
    };
  }, []);

  return (
    <>
      <svg ref={svgRef} className="rh-route" aria-hidden="true">
        <defs>
          <linearGradient
            id="rh-route-ink"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop offset="0" />
            <stop offset="1" />
          </linearGradient>
        </defs>
        <path className="rh-route-track" />
        <path className="rh-route-line" />
      </svg>
  {/* Its own layer, so it passes over the stops while the road runs under everything. */}
      <svg className="rh-traveller" aria-hidden="true">
        <g>
          <circle r="15" />
          <circle r="7" />
        </g>
      </svg>
    </>
  );
}
