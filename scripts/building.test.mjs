import assert from "node:assert/strict";
import { test } from "vitest";
import building from "../src/concepts/2/building.ts";
import { checkBuilding, checkModel } from "./check-building.mjs";
import { growth } from "./growth.mjs";
import { exhibitPlan, makeBuilding } from "./make-building.mjs";

test("the filed building reproduces its exhibit plan", () => {
  assert.equal(JSON.stringify(building), JSON.stringify(makeBuilding(exhibitPlan, building)), "Regenerate building.ts");
  checkBuilding(building, exhibitPlan);
});

test("the 3D model has solid slabs, walls and roofs with open doorways", () => {
  checkModel(building.floors);
});

test("expanding the galleries and tower retains the original exhibit addresses", () => {
  growth();
});
