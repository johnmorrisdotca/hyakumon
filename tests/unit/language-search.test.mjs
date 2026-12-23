// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  history.replaceState(null, "", "/");
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["xx", "ja-JP", "en"]);
});
afterEach(() => vi.restoreAllMocks());

test("reads link, saved and browser languages in order and remembers an explicit choice", async () => {
  localStorage.setItem("hyakumon.prefs", JSON.stringify({ v: 1, lang: "de" }));
  history.replaceState(null, "", "/directory?lang=zh-TW");
  const { lang, onLang, setLang, startingLanguage, t } = await import("../../src/concepts/2/i18n/index.ts");
  expect(lang()).toBe("zh-Hant");
  expect(document.documentElement.lang).toBe("zh-Hant");
  expect(startingLanguage()).toEqual({ code: "zh-Hant", fromLink: true });
  expect(JSON.parse(localStorage.getItem("hyakumon.prefs")).lang).toBe("de");

  history.replaceState(null, "", "/directory?lang=unknown");
  expect(startingLanguage()).toEqual({ code: "de", fromLink: false });
  const listener = vi.fn();
  const unsubscribe = onLang(listener);
  await setLang("ja-JP", { remember: true });
  expect(listener).toHaveBeenCalledWith("ja");
  expect(t("chrome.directory")).toBe("館内案内");
  expect(JSON.parse(localStorage.getItem("hyakumon.prefs")).lang).toBe("ja");
  unsubscribe();
  await setLang("unsupported");
  expect(lang()).toBe("en");
  expect(listener).toHaveBeenCalledTimes(1);
});

test("falls back to the browser language and formats counts and placeholders for that language", async () => {
  const { lang, numeral, ordinal, setLang, startingLanguage, t } = await import("../../src/concepts/2/i18n/index.ts");
  expect(startingLanguage()).toEqual({ code: "ja", fromLink: false });
  expect(lang()).toBe("ja");
  expect(numeral(3)).toBe("三");
  expect(numeral(11)).toBe("11");
  expect(ordinal(1)).toBe("1");
  await setLang("en");
  expect([1, 2, 3, 11, 12, 13, 21].map(ordinal)).toEqual(["1st", "2nd", "3rd", "11th", "12th", "13th", "21st"]);
  expect(t("finder.found", { n: 3 })).toBe("Crests found: 3");
  expect(t("finder.found")).toBe("Crests found: {n}");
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
