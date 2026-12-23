import { expect, test } from "vitest";
import { matcher, prepareSearch } from "../../src/concepts/2/search.ts";

test("Latin letters are found from the start of a word, never across a space", () => {
  expect(matcher("kiri")(["Rock iris (kakitsubata)"], [])).toBe(false);
  for (const name of ["Paulownia (kiri)", "gosan-no-kiri", "Kiri"]) expect(matcher("kiri")([name], [])).toBe(true);
  expect(matcher("rock iris")(["Rock iris (kakitsubata)"], [])).toBe(true);
  expect(matcher("mitsubaaoi")(["maru-ni-mitsuba-aoi"], [])).toBe(true);
  expect(matcher("kakitsu")(["Rock iris (kakitsubata)"], [])).toBe(true);
  expect(matcher("葵")(["三つ葉葵"], [])).toBe(true);
});

test("Romaji of any kind is found from the start of a word, never inside a reading", async () => {
  await prepareSearch();
  const hikiryo = [["mitsuboshi-ni-hitotsu-hikiryo"], ["三つ星に一つ引両", "みつぼしにひとつひきりょう"]];
  const cherry = [["maru-ni-yae-zakura"], ["丸に八重桜", "まるにやえざくら"]];
  expect(matcher("kiri")(...hikiryo)).toBe(false);
  for (const query of ["hikiryo", "hikiryou", "hikiryō", "hitotu", "mituboshi", "hitotsu hikiryou"]) expect(matcher(query)(...hikiryo), query).toBe(true);
  for (const query of ["yae zakura", "yaezakura", "maruni"]) expect(matcher(query)(...cherry), query).toBe(true);
  expect(matcher("sakura")(...cherry)).toBe(false);
  expect(matcher("ひきりょう")(...hikiryo)).toBe(true);
  for (const query of ["huji", "fuji", "hanahuji"]) expect(matcher(query)(["hana-fuji"], ["花藤", "はなふじ"]), query).toBe(true);
  for (const query of ["ougi", "oogi", "ogi"]) expect(matcher(query)(["gangi-ogi"], ["雁木扇", "がんぎおうぎ"]), query).toBe(true);
  for (const query of ["kasi", "かし"]) expect(matcher(query)(["hana-kaji"], ["花梶", "はなかじ"]), query).toBe(false);
  expect(matcher("kikyou")(["mitsu-yose-kikyo-profile"], ["三つ寄せ桔梗", "みつよせききょう"])).toBe(true);
  expect(matcher("tomoe")([], ["ともえ"])).toBe(true);
});
