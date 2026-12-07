import assert from "node:assert/strict";
import { coverage } from "./coverage.mjs";

const manifest = {
  version: "test",
  chapters: [{ id: "plants" }, { id: "animals" }],
  families: [{ id: "kiri", chapter: "plants" }, { id: "cho", chapter: "animals" }],
  crests: [
    { id: "one", family: "kiri", origin: "book" },
    { id: "two", family: "kiri", origin: "variant" },
    { id: "three", family: "cho", origin: "variant" },
  ],
};
const report = coverage(manifest, [
  { key: "gallery/kiri/1", kind: "gallery", crests: ["one", "two"] },
  { key: "tower/1", kind: "tower", crests: ["two"] },
]);
assert.equal(report.hung, 2);
assert.equal(report.exactlyTwice, 1);
assert.deepEqual(report.locations.two, ["gallery/kiri/1", "tower/1"]);
assert.deepEqual(report.waitingByChapter, { plants: {}, animals: { cho: ["three"] } });
assert.deepEqual(report.variants, { package: 2, hung: 1, waiting: 1 });
console.log("Coverage checks passed");
