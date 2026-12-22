import { houseCrests, WARRIOR_HOUSES } from "@johnmorrisdotca/kamon-crests/manifest";
import assert from "node:assert/strict";
import { test } from "vitest";
import catalogue from "../src/concepts/2/catalogue.ts";
import { BAY_HOUSES, GOLDEN, HALL_ALIASES, HOUSES, TOWER } from "../src/concepts/2/halls.ts";
import { GALLERY_CAPACITY, museumPlan } from "../src/concepts/2/plan.ts";
import opening from "./opening-rooms.json" with { type: "json" };

const plan = museumPlan(catalogue, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
const byKey = new Map(plan.map((room) => [room.key, room]));


test("hangs every crest exactly once across the family galleries", () => {
  assert.equal(byKey.size, plan.length);
  const galleries = plan.filter((r) => r.kind === "gallery");
  const hung = galleries.flatMap((r) => r.crests);
  assert.equal(new Set(hung).size, hung.length);
  assert.deepEqual([...hung].sort(), Object.keys(catalogue.crests).sort());
  assert(galleries.every((r) => r.crests.length <= GALLERY_CAPACITY));
  assert(TOWER.every((r, i) => !i || TOWER[i - 1].score <= r.score));
});

test("keeps each Samurai house together in one bay", () => {
  const samurai = plan.filter((r) => r.kind === "samurai");
  assert(samurai.every((bay) => bay.crests.length <= 8));
  for (const house of HOUSES) {
    const bays = samurai.filter((bay) => bay.works.some((work) => work.house === house));
    assert.equal(bays.length, 1);
    assert.deepEqual(bays[0].works.filter((w) => w.house === house).map((w) => w.id), house.crests);
  }
});

test("hangs in a house only the crests the package gives it", () => {
  for (const house of HOUSES) {
    const ja = house.note?.ja ?? house.ja;
    if (!house.id) {
      assert(!WARRIOR_HOUSES.some((w) => w.ja === ja), `${ja} has a package id the hall does not use`);
      continue;
    }
    const given = new Set(houseCrests(house.id).map((c) => c.id));
    assert.deepEqual(house.crests.filter((id) => !given.has(id)), [], house.id);
  }
});

test("preserves opening-day exhibits and their addresses", () => {
  const openingFamilies = [...new Set(Object.keys(opening).filter((key) => key.startsWith("gallery/")).map((key) => key.split("/")[1]))];
  assert.deepEqual(catalogue.families.slice(0, openingFamilies.length).map((f) => f.id), openingFamilies);
  for (const [key, ids] of Object.entries(opening)) {
    const room = byKey.get(key);
    assert(room, key);
    if (room.kind === "gallery") assert.deepEqual(room.crests.slice(0, ids.length), ids, key);
    else for (const id of ids) {
      assert(room.crests.includes(id) || HALL_ALIASES[`${key}/${id}`] === id, `${key}/${id}`);
      // a crest the package gives no house of the hall leaves it, and its old address opens its gallery
      const owed = room.kind !== "samurai" || HOUSES.some((house) => !house.id ? house.crests.includes(id) : houseCrests(house.id).some((c) => c.id === id));
      if (owed) assert(plan.some((r) => r.kind === room.kind && r.crests.includes(id)), id);
    }
  }
});
