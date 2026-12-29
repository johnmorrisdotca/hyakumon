import { MANIFEST } from "@johnmorrisdotca/kamon-crests/manifest";
import { readingsOf } from "@johnmorrisdotca/nanori";
import { expect, test } from "vitest";
import { surnames } from "../../src/concepts/2/data/surnames.ts";
import { kameiAt, kameiPath } from "../../src/concepts/2/kamei.ts";

test("the 216 distinct spellings follow the frequency of their most common reading", () => {
  expect(surnames).toHaveLength(216);
  expect(new Set(surnames.map((name) => name.ja)).size).toBe(216);
  let previous = Infinity;
  for (const name of surnames) {
    const [first] = readingsOf(name.ja, { kind: "family" });
    expect(first.hiragana, name.ja).toBe(name.reading);
    expect(first.romaji, name.ja).toBe(name.romaji);
    expect(first.count, name.ja).toBeLessThanOrEqual(previous);
    previous = first.count;
  }
});

test("each plaque has the recorded crests for its exact spelling", () => {
  for (const name of surnames) {
    const ids = MANIFEST.filter((crest) => crest.families.some((family) => family.ja === name.ja))
      .map((crest) => crest.id);
    expect(name.crests, name.ja).toEqual(ids);
  }
  expect(kameiAt("/kamei/安田").crests).toEqual([]);
});

test("numbers distinguish names with the same reading and survive a changed slug", () => {
  expect(kameiPath(surnames[0])).toBe("/kamei/1/sato");
  expect(kameiPath(surnames[215])).toBe("/kamei/216/kuwabara");
  expect(kameiAt("/kamei/39/saito").ja).toBe("斎藤");
  expect(kameiAt("/kamei/71/saito").ja).toBe("斉藤");
  expect(kameiAt("/kamei/1/old")).toBe(surnames[0]);
  for (const path of ["/kamei", "/kamei/0", "/kamei/217", "/kamei/saito", "/kamei/1/sato/extra"]) {
    expect(kameiAt(path)).toBeUndefined();
  }
});
