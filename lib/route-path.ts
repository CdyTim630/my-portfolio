/** Geometry for the scroll route: right-angle streets with rounded corners. */
export type Point = { x: number; y: number };
export type Route = { d: string; points: Point[]; lengths: number[]; total: number };

const cornerSteps = 8;

/** Rounds every interior corner and measures the result, without touching the DOM. */
export function buildRoute(corners: Point[], radius: number): Route {
  const points: Point[] = [];
  corners.forEach((corner, index) => {
    const before = corners[index - 1];
    const after = corners[index + 1];
    if (!before || !after) {
      points.push(corner);
      return;
    }
    const lengthIn = Math.hypot(corner.x - before.x, corner.y - before.y);
    const lengthOut = Math.hypot(after.x - corner.x, after.y - corner.y);
    const r = Math.min(radius, lengthIn / 2, lengthOut / 2);
    if (r < 0.5) {
      points.push(corner);
      return;
    }
    const start = toward(corner, before, r / lengthIn);
    const end = toward(corner, after, r / lengthOut);
    for (let step = 0; step <= cornerSteps; step++) {
      const t = step / cornerSteps;
      const u = 1 - t;
      points.push({
        x: u * u * start.x + 2 * u * t * corner.x + t * t * end.x,
        y: u * u * start.y + 2 * u * t * corner.y + t * t * end.y,
      });
    }
  });

  const lengths: number[] = [];
  points.forEach((point, index) => {
    const previous = points[index - 1];
    lengths.push(
      previous
        ? lengths[index - 1] + Math.hypot(point.x - previous.x, point.y - previous.y)
        : 0,
    );
  });
  const d = points
    .map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join("");
  return { d, points, lengths, total: lengths.at(-1) ?? 0 };
}

/** Joins stops from top to bottom, turning `lead` px above each one. */
export function connectStops(stops: (Point & { lead: number })[]): Point[] {
  const corners: Point[] = [];
  stops.forEach((stop, index) => {
    const previous = stops[index - 1];
    if (previous && Math.abs(previous.x - stop.x) > 1) {
      const y = Math.max(previous.y + 1, stop.y - stop.lead);
      corners.push({ x: previous.x, y }, { x: stop.x, y });
    }
    corners.push({ x: stop.x, y: stop.y });
  });
  return corners;
}

/** How far along a downward route you are once it has reached height `y`. */
export function lengthAtY(route: Route, y: number): number {
  const { points, lengths } = route;
  const next = points.findIndex((point) => point.y > y);
  if (next === -1) return route.total;
  if (next === 0) return 0;
  const from = points[next - 1];
  const share = (y - from.y) / (points[next].y - from.y);
  return lengths[next - 1] + share * (lengths[next] - lengths[next - 1]);
}

/**
 * Maps a height on the page to a distance along the route, like `lengthAtY`, but
 * spreads each sideways street over `reach` px of scroll either side of it.
 * Without this a crossing has no height of its own and would pass in an instant.
 */
export function createPace(route: Route, corners: Point[], reach: number) {
  const first = route.points[0]?.y ?? 0;
  const end = route.points.at(-1)?.y ?? 0;
  const turns = corners.flatMap((corner, index) => {
    const before = corners[index - 1];
    return before && before.y === corner.y && before.x !== corner.x ? [corner.y] : [];
  });
  const spans = turns.map((y, index) => {
    const above = index ? (turns[index - 1] + y) / 2 : first;
    const below = index < turns.length - 1 ? (y + turns[index + 1]) / 2 : end;
    const from = Math.max(above, y - reach);
    const to = Math.min(below, y + reach);
    return { from, to, start: lengthAtY(route, from), finish: lengthAtY(route, to) };
  });
  return (y: number) => {
    const span = spans.find(({ from, to }) => y > from && y < to);
    if (!span) return lengthAtY(route, y);
    const share = (y - span.from) / (span.to - span.from);
    return span.start + share * (span.finish - span.start);
  };
}

export function pointAtLength(route: Route, length: number): Point {
  const { points, lengths } = route;
  const next = lengths.findIndex((value) => value >= length);
  if (next === -1) return points[points.length - 1];
  if (next === 0) return points[0];
  const share = (length - lengths[next - 1]) / (lengths[next] - lengths[next - 1] || 1);
  return toward(points[next - 1], points[next], share);
}

function toward(from: Point, to: Point, share: number): Point {
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}
