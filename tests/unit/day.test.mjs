import { expect, test } from "vitest";
import { dayKey, parseDay, pickFor, roundFor } from "../../src/concepts/2/day.ts";

test("a dated address is a real day, from the first one to a week ahead", () => {
  const today = new Date(2026, 11, 22);
  for (const good of ["2026-12-03", "2026-12-22", "2026-12-29"]) expect(dayKey(parseDay(good, today))).toBe(good);
  for (const bad of ["2026-12-02", "2026-12-30", "2026-12-32", "2026-02-30", "22-12-2026", "today", ""]) expect(parseDay(bad, today)).toBeNull();
});

test("a day that has come keeps its crest", () => {
  expect(roundFor(new Date(2026, 11, 22))).toBe(1249);
  expect(pickFor(new Date(2026, 11, 3), 1248)).toBe(1111);
});
