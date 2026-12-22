import { expect, test } from "vitest";
import { matcher } from "../../src/concepts/2/search.ts";

test("Latin letters are found from the start of a word, never across a space", () => {
  expect(matcher("kiri")(["Rock iris (kakitsubata)"], [])).toBe(false);
  for (const name of ["Paulownia (kiri)", "gosan-no-kiri", "Kiri"]) expect(matcher("kiri")([name], [])).toBe(true);
  expect(matcher("rock iris")(["Rock iris (kakitsubata)"], [])).toBe(true);
  expect(matcher("mitsubaaoi")(["maru-ni-mitsuba-aoi"], [])).toBe(true);
  expect(matcher("kakitsu")(["Rock iris (kakitsubata)"], [])).toBe(true);
  expect(matcher("葵")(["三つ葉葵"], [])).toBe(true);
});
