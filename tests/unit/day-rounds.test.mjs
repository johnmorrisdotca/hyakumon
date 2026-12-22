import { expect, test } from "vitest";
import { nextRounds } from "../../scripts/make-day-rounds.mjs";
import catalogue from "../../src/concepts/2/catalogue.ts";
import rounds from "../../src/concepts/2/data/day-rounds.ts";

const first = { from: "2026-12-03", upTo: 1249 };

test("new crests get a round of their own, later than any dated address has reached", () => {
  expect(nextRounds([first], 1249, new Date(2026, 11, 22))).toEqual([first]);
  const added = nextRounds([first], 1300, new Date(2026, 11, 22));
  expect(added).toEqual([first, { from: "2027-01-06", upTo: 1300 }]);
  // still out of reach a few days later, so it gives way; once reached it stays
  expect(nextRounds(added, 1310, new Date(2026, 11, 25))).toEqual([first, { from: "2027-01-09", upTo: 1310 }]);
  expect(nextRounds(added, 1310, new Date(2027, 0, 1))).toEqual([...added, { from: "2027-01-16", upTo: 1310 }]);
});

test("every crest in the catalogue has a round", () => {
  expect(rounds[0]).toEqual(first);
  expect(rounds.at(-1).upTo).toBeGreaterThanOrEqual(Math.max(...Object.values(catalogue.crests).map((crest) => crest[4])));
});
