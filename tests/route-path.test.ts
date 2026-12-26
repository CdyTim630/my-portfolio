import { describe, expect, it } from "vitest";
import { buildRoute, connectStops, createPace, lengthAtY, pointAtLength } from "@/lib/route-path";

const stops = [
  { x: 300, y: 0, lead: 0 },
  { x: 20, y: 200, lead: 60 },
  { x: 20, y: 500, lead: 60 },
];

describe("scroll route", () => {
  it("turns above the next stop and runs straight between aligned stops", () => {
    expect(connectStops(stops)).toEqual([
      { x: 300, y: 0 },
      { x: 300, y: 140 },
      { x: 20, y: 140 },
      { x: 20, y: 200 },
      { x: 20, y: 500 },
    ]);
  });

  it("never doubles back when a stop is closer than its lead", () => {
    const corners = connectStops([stops[0], { x: 20, y: 30, lead: 90 }]);
    corners.slice(1).forEach((corner, index) => expect(corner.y).toBeGreaterThanOrEqual(corners[index].y));
  });

  it("passes through every stop at the length reported for its height", () => {
    const route = buildRoute(connectStops(stops), 24);
    for (const stop of stops.slice(1)) {
      const point = pointAtLength(route, lengthAtY(route, stop.y));
      expect(point.x).toBeCloseTo(stop.x, 3);
      expect(point.y).toBeCloseTo(stop.y, 3);
    }
    expect(lengthAtY(route, -50)).toBe(0);
    expect(lengthAtY(route, 9999)).toBe(route.total);
    // Rounded corners are shorter than square ones.
    expect(route.total).toBeLessThan(780);
    expect(route.total).toBeGreaterThan(700);
  });

  it("gives a sideways street its own share of the scroll", () => {
    const corners = connectStops(stops);
    const route = buildRoute(corners, 24);
    const pace = createPace(route, corners, 100);
    const samples = Array.from({ length: 101 }, (_, index) => pace(index * 5));
    samples.slice(1).forEach((length, index) => {
      expect(length).toBeGreaterThanOrEqual(samples[index]);
      // 280px of street would otherwise pass within a single step.
      expect(length - samples[index]).toBeLessThan(20);
    });
    expect(pace(-10)).toBe(0);
    expect(pace(500)).toBeCloseTo(route.total, 3);
    expect(pace(400)).toBeCloseTo(lengthAtY(route, 400), 3);
  });
});
