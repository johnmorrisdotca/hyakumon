import { expect, test } from "vitest";
import { matcher } from "../../src/concepts/2/search.ts";

const crest = ["tsuki-boshi", "Crescent and star", "月星", "つきぼし", "063-01", "945"];

test("finds a crest by its room, its code in the room and its catalogue number", () => {
  for (const q of ["063", "063-01", "063–01", "06301", "945"]) expect(matcher(q)(crest, crest.slice(2, 4))).toBe(true);
  for (const q of ["064", "063-02", "946"]) expect(matcher(q)(crest, crest.slice(2, 4))).toBe(false);
});
