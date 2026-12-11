import assert from "node:assert/strict";
import { test } from "vitest";
import catalogue from "../src/concepts/2/catalogue.ts";
import { empty, version } from "../src/concepts/2/data/book-families.ts";
import { coverage } from "./coverage.mjs";
import { emptyBookFamilies } from "./make-book-families.mjs";

test("reports placement, repeats, variants and works still waiting", () => {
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
});

test("lists the unrepresented book families with their best label and location", () => {
  assert.equal(version, catalogue.version, "Regenerate the 1892 book families after updating the catalogue");
  const cell = { frame: 5, page: "L", row: 1, col: 1, name: null, ourId: null, labelConfidence: "likely" };
  const sample = {
    families: [{ ja: "船", crests: ["one"] }, { ja: "藤", crests: ["two"] }, { ja: "竹", crests: [] }],
    crests: { one: ["Boat", "舟の丸"], two: ["Wisteria", "下がり藤"] },
  };
  const rows = [
    { ...cell, family: "芭蕉" },
    { ...cell, family: "芭蕉", col: 2, labelConfidence: "sure" },
    { ...cell, family: "舟", col: 3 },
    { ...cell, family: "藤", col: 4 },
    { ...cell, family: "鳩", row: 2, ourId: "old-id" },
    { ...cell, family: "竹", row: 2, col: 2 },
    { ...cell, family: "蔓", row: 2, col: 3 },
    { ...cell, family: "蔓", row: 2, col: 4, ourId: "two" },
    { ...cell, family: "蔓", row: 3 },
    { ...cell, family: "藤の花", row: 3, col: 2, name: "下がり藤" },
    { ...cell, family: null, row: 3, col: 3 },
  ];
  assert.deepEqual(emptyBookFamilies(rows, sample), [
    { family: "芭蕉", frame: 5, page: "L", row: 1, col: 2 },
    { family: "鳩", frame: 5, page: "L", row: 2, col: 1 },
    { family: "竹", frame: 5, page: "L", row: 2, col: 2 },
  ]);
  assert.equal(new Set(empty.map((record) => record.family)).size, empty.length);
  assert(!empty.some(({ family }) => catalogue.families.some((entry) => entry.ja === family && entry.crests.length)));
});
