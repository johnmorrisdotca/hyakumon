import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import building from "../src/concepts/2/building.ts";
import catalogue from "../src/concepts/2/catalogue.ts";
import { BAY_HOUSES, GOLDEN, HOUSES, TOWER } from "../src/concepts/2/halls.ts";
import { museumPlan } from "../src/concepts/2/plan.ts";
import { checkBuilding } from "./check-building.mjs";
import { exhibitPlan, makeBuilding } from "./make-building.mjs";
import { extendTower } from "./tower-growth.mjs";

function scaledCatalogue(total) {
  const current = Object.keys(catalogue.crests).length;
  const quotas = catalogue.families.map((family) => family.crests.length * total / current);
  const counts = quotas.map(Math.floor);
  const remainder = total - counts.reduce((sum, count) => sum + count, 0);
  const order = quotas.map((quota, index) => ({ index, fraction: quota - counts[index] }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const { index } of order.slice(0, remainder)) counts[index]++;
  return {
    ...catalogue,
    families: catalogue.families.map((family, i) => {
      const crests = family.crests.slice(0, counts[i]);
      for (let n = crests.length; n < counts[i]; n++) crests.push(`projection-${family.id}-${n + 1}`);
      return { ...family, crests };
    }),
  };
}

function stable(before, after, previousPlan, plan) {
  const byKey = new Map(plan.map((room) => [room.key, room]));
  for (const room of previousPlan) {
    const current = byKey.get(room.key);
    assert(current, room.key);
    assert.equal(current.path, room.path, room.key);
    assert.deepEqual(current.crests.slice(0, room.crests.length), room.crests, room.key);
  }
  for (const [id, wing] of Object.entries(before.wings))
    for (const [key, slot] of Object.entries(wing.placement))
      assert.deepEqual(after.wings[id].placement[key], slot, key);
  const positions = new Map(after.floors.flatMap((floor) => floor.rooms.filter((room) => room.path)
    .map((room) => [room.id, [floor.level, room.polygon]])));
  for (const floor of before.floors) for (const room of floor.rooms.filter((room) => room.path))
    assert.deepEqual(positions.get(room.id), [floor.level, room.polygon], room.id);
}

export function growth() {
  const scores = catalogue.families.flatMap((family) => family.crests.map((id) =>
    ({ id, family: family.id, stats: { score: catalogue.crests[id][5] } })));
  const towerIds = new Set(TOWER.map(({ id }) => id));
  const alreadyHung = scores.filter(({ id }) => towerIds.has(id));
  const largest = TOWER.at(-1).score;
  const qualified = Array.from({ length: 10 }, (_, i) => ({
    id: `projection-tower-${i + 1}`, family: `projection-tower-${i + 1}`, stats: { score: largest + i + 1 },
  }));
  assert.deepEqual(extendTower(TOWER, [...alreadyHung, ...qualified.slice(1)]), TOWER);
  const extended = extendTower(TOWER, [...alreadyHung, ...qualified]);
  assert.deepEqual(extended.slice(0, TOWER.length), TOWER);
  assert.equal(extended.length, TOWER.length + 10);
  const towerPlan = museumPlan(catalogue, extended, HOUSES, GOLDEN, BAY_HOUSES);
  const taller = makeBuilding(towerPlan, building);
  stable(building, taller, exhibitPlan, towerPlan);
  assert.deepEqual(taller.floors.at(-1).outline, building.floors.at(-1).outline);
  checkBuilding(taller, towerPlan);

  const current = Object.keys(catalogue.crests).length;
  let before = building, previousPlan = exhibitPlan;
  return [1000, 1500, 2500, 5000].map((total) => {
    const scaled = scaledCatalogue(total);
    const plan = museumPlan(scaled, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
    const galleries = plan.filter((room) => room.kind === "gallery");
    assert.equal(galleries.reduce((sum, room) => sum + room.crests.length, 0), total);
    // A control below the current collection keeps the built geometry and leaves omitted works' places free.
    const control = total < current;
    const scaledFamilies = new Map(scaled.families.map((f) => [f.id, new Set(f.crests)]));
    const controlPlan = control ? exhibitPlan.map((room) => room.kind !== "gallery" ? room : ({
      ...room, crests: room.crests.filter((id) => scaledFamilies.get(room.family.id).has(id)),
    })) : plan;
    const candidate = makeBuilding(controlPlan, before);
    checkBuilding(candidate, controlPlan);
    stable(before, candidate, control ? controlPlan : previousPlan, controlPlan);
    const wings = Object.fromEntries(Object.entries(candidate.wings).map(([id, wing]) => [id, {
      floors: wing.floors - before.wings[id].floors,
      annexes: (wing.depth - before.wings[id].depth) / 6,
      reserve: wing.reserve,
    }]));
    if (!control) [before, previousPlan] = [candidate, plan];
    return { total, galleries: controlPlan.filter((room) => room.kind === "gallery").length, wings, tower: TOWER.length / 10, area: candidate.area };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const scenario of growth()) console.log(JSON.stringify(scenario));
}
