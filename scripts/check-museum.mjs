import assert from "node:assert/strict";
import catalogue from "../concepts/2/catalogue.js";
import { BAY_HOUSES, GOLDEN, HALL_ALIASES, HOUSES, TOWER } from "../concepts/2/halls.js";
import { GALLERY_CAPACITY, museumPlan } from "../concepts/2/plan.js";
import opening from "./opening-rooms.json" with { type: "json" };

const plan = museumPlan(catalogue, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
const byKey = new Map(plan.map((room) => [room.key, room]));
assert.equal(byKey.size, plan.length);
const galleries = plan.filter((r) => r.kind === "gallery");
const hung = galleries.flatMap((r) => r.crests);
assert.equal(new Set(hung).size, hung.length);
assert.deepEqual([...hung].sort(), Object.keys(catalogue.crests).sort());
assert(galleries.every((r) => r.crests.length <= GALLERY_CAPACITY));
assert(TOWER.every((r, i) => !i || TOWER[i - 1].score <= r.score));

const samurai = plan.filter((r) => r.kind === "samurai");
assert(samurai.every((bay) => bay.crests.length <= 8));
for (const house of HOUSES) {
  const bays = samurai.filter((bay) => bay.works.some((work) => work.house === house));
  assert.equal(bays.length, 1);
  assert.deepEqual(bays[0].works.filter((w) => w.house === house).map((w) => w.id), house.crests);
}
const openingFamilies = [...new Set(Object.keys(opening).filter((key) => key.startsWith("gallery/")).map((key) => key.split("/")[1]))];
assert.deepEqual(catalogue.families.slice(0, openingFamilies.length).map((f) => f.id), openingFamilies);
for (const [key, ids] of Object.entries(opening)) {
  const room = byKey.get(key);
  assert(room, key);
  if (room.kind === "gallery") assert.deepEqual(room.crests.slice(0, ids.length), ids, key);
  else for (const id of ids) {
    assert(room.crests.includes(id) || HALL_ALIASES[`${key}/${id}`] === id, `${key}/${id}`);
    assert(plan.some((r) => r.kind === room.kind && r.crests.includes(id)), id);
  }
}
console.log(`Museum checks passed for ${galleries.length} galleries and ${hung.length} crests`);
