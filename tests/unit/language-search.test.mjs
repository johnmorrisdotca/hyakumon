// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  history.replaceState(null, "", "/");
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["xx", "ja-JP", "en"]);
});
afterEach(() => vi.restoreAllMocks());

test("takes the language from the address alone and remembers only an explicit choice", async () => {
  localStorage.setItem("hyakumon.prefs", JSON.stringify({ v: 1, lang: "de" }));
  history.replaceState(null, "", "/zh-Hant/directory");
  const { chosen, lang, localPath, remember, t } = await import("../../src/concepts/2/i18n/index.ts");
  expect(lang()).toBe("zh-Hant");
  expect(document.documentElement.lang).toBe("zh-Hant");
  expect([localPath("/"), localPath("/book"), localPath("/?sheet=a"), localPath("/search?q=a")]).toEqual(["/zh-Hant", "/zh-Hant/book", "/zh-Hant?sheet=a", "/zh-Hant/search?q=a"]);
  expect(t("chrome.directory")).not.toBe("Directory");
  expect(chosen()).toBe(true);
  remember("ja");
  expect(lang()).toBe("zh-Hant");
  expect(JSON.parse(localStorage.getItem("hyakumon.prefs")).lang).toBe("ja");
});

test("an English address is English whatever the browser asks for, and formats counts and placeholders", async () => {
  const { chosen, lang, numeral, ordinal, t } = await import("../../src/concepts/2/i18n/index.ts");
  expect(chosen()).toBe(false);
  expect(lang()).toBe("en");
  expect([1, 2, 3, 11, 12, 13, 21].map(ordinal)).toEqual(["1st", "2nd", "3rd", "11th", "12th", "13th", "21st"]);
  expect(numeral(3)).toBe("3");
  expect(t("finder.found", { n: 3 })).toBe("Crests found: 3");
  expect(t("finder.found")).toBe("Crests found: {n}");
});

test("counts in Japanese at a Japanese address", async () => {
  history.replaceState(null, "", "/ja");
  const { numeral, ordinal } = await import("../../src/concepts/2/i18n/index.ts");
  expect(numeral(3)).toBe("三");
  expect(numeral(11)).toBe("11");
  expect(ordinal(1)).toBe("1");
});

test("splits an address into its language and the rest, and knows no other code", async () => {
  const { pathIn, splitPath } = await import("../../src/concepts/2/i18n/languages.ts");
  expect(splitPath("/ja")).toEqual({ code: "ja", path: "/" });
  expect(splitPath("/zh-Hans/mon/1/x")).toEqual({ code: "zh-Hans", path: "/mon/1/x" });
  for (const path of ["/", "/en/book", "/JA/book", "/xx", "/japan", "/gallery/ko"]) expect(splitPath(path)).toEqual({ code: "en", path });
  expect(pathIn("en", "/book")).toBe("/book");
  expect(pathIn("de", "/")).toBe("/de");
});

test("matches kana and folded Latin text before the romaji reader loads", async () => {
  const { matcher } = await import("../../src/concepts/2/search.ts");
  expect(matcher("キ リ")([], ["きり"])).toBe(true);
  expect(matcher("Tō-Kyō")(["Tokyo"], [])).toBe(true);
  expect(matcher("tyou")([], ["ちょう"])).toBe(false);
  expect(matcher("asanoha")(["paulownia"], ["きり"])).toBe(false);
});

test("rechecks pending searches after the reader loads and matches alternate romanizations", async () => {
  const { matcher, prepareSearch } = await import("../../src/concepts/2/search.ts");
  const first = vi.fn(() => matcher("tyou")([], ["ちょう"]));
  const second = vi.fn(() => matcher("shippou")([], ["しっぽう"]));
  await expect(Promise.all([prepareSearch(first), prepareSearch(second)])).resolves.toEqual([true, true]);
  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledOnce();
});
