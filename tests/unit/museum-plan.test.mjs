import { expect, test } from "vitest";
import { floorSvg } from "../../src/concepts/2/building-draw.ts";
import { covered } from "../../src/concepts/2/building-mesh.ts";
import building from "../../src/concepts/2/building.ts";

test("uses the same frame on every floor and draws the visitor marker above all other layers", () => {
  const floor = building.floors.find(({ rooms }) => rooms.some(({ id }) => id === "gallery/kiri/1"));
  const here = floor.rooms.find(({ id }) => id === "gallery/kiri/1");
  const hits = new Map();
  const options = {
    north: "N",
    scale: "36 m",
    ariaLabel: 'Exhibits & "facilities"',
    name: ({ kind }) => kind,
    code: ({ id }) => id,
    href: ({ path }) => path,
    selected: here.id,
    hit: ({ id, href, selected }) => {
      hits.set(id, { href, selected });
      return "";
    },
  };
  const withMarker = floorSvg(floor, { ...options, here });
  expect(hits.get(here.id)).toEqual({ href: "/gallery/kiri", selected: true });
  expect(withMarker).toContain('aria-label="Exhibits &amp; &quot;facilities&quot;"');
  expect(withMarker).toMatch(/<g class="map-here">.*<\/g>\s*<\/svg>$/);

  const frames = building.floors.map((entry) => /viewBox="([^"]+)"/.exec(floorSvg(entry, options))[1]);
  expect(new Set(frames).size).toBe(1);
  expect(floorSvg(building.floors[0], options)).not.toContain('class="map-below"');
  expect(floorSvg(building.floors[1], options)).toContain('class="map-below"');
});

test("a point is covered only when a triangle of the model is drawn over it and nearer", () => {
  const wall = new Float32Array([0, 0, 1, 0, 0, 0, 10, 0, 1, 0, 0, 0, 0, 10, 1, 0, 0, 0]);
  const flat = new Float32Array([0, 0, 1, 0, 0, 0, 5, 5, 1, 0, 0, 0, 10, 10, 1, 0, 0, 0]);
  const points = [[2, 2, 2], [2, 2, 0], [2, 2, 1.1], [9, 9, 2]];
  expect(covered(points, [flat, wall], (point) => point, 0.5)).toEqual([true, false, false, false]);
});
