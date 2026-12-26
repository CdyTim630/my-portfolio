import { buildRoute, type Point } from "@/lib/route-path";

const width = 168;
const height = 112;
/** Close enough to the middle to stay in view where a wide card crops the map. */
const lanes = [29, 47, 65, 83];

/** Places the stops from left to right; the same article always gets the same map. */
function place(id: number, count: number): Point[] {
  const stations: Point[] = [];
  let seed = id * 7919;
  let lane = (id * 5) % lanes.length;
  for (let index = 0; index < count; index++) {
    stations.push({ x: (width / count) * (index + 0.5), y: lanes[lane] });
    seed = (seed * 1103515245 + 12345) % 2147483648;
    // Any lane, the same one included, so some stretches run straight on.
    lane = Math.floor(seed / 65536) % lanes.length;
  }
  return stations;
}

/** The article as a small route map: one stop per section, and its own way through them. */
export default function ArticleArt({ id, stops }: { id: number; stops: number }) {
  const stations = place(id, Math.min(6, Math.max(2, stops)));
  const corners = stations.flatMap((station, index) => {
    const next = stations[index + 1];
    const turn = next && (station.x + next.x) / 2;
    return next && turn ? [station, { x: turn, y: station.y }, { x: turn, y: next.y }] : [station];
  });
  const route = buildRoute(
    [{ x: -8, y: corners[0].y }, ...corners, { x: width + 8, y: corners.at(-1)!.y }],
    10,
  );
  return (
    <svg className="rh-art" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path className="rh-art-streets" d="M-60 29H228M-60 47H228M-60 65H228M-60 83H228M28 -40V152M70 -40V152M112 -40V152M154 -40V152" />
      <path className="rh-art-route" d={route.d} pathLength={1} />
      {stations.map(({ x, y }) => (
        <circle key={x} cx={x} cy={y} r="5" />
      ))}
    </svg>
  );
}
