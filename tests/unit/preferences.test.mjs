// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const KEY = "hyakumon.prefs";
const OLD_SETTINGS = "hyakumon.whiteroom.settings";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

test("migrates old settings, preserving choices except the retired bilingual captions", async () => {
  localStorage.setItem(OLD_SETTINGS, JSON.stringify({ speed: 2, captions: "both", guides: false }));
  const { prefs, VERSION } = await import("../../src/concepts/2/store.ts");
  expect(prefs.get("settings")).toEqual({ speed: 2, guides: false });
  prefs.set("lang", "ja");
  expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ v: VERSION, settings: { speed: 2, guides: false }, lang: "ja" });
});

test("updates a current record without losing settings or directory choices on reload", async () => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, settings: { captions: "ja" }, finder: "list" }));
  let { prefs } = await import("../../src/concepts/2/store.ts");
  prefs.set("lang", "en");
  vi.resetModules();
  ({ prefs } = await import("../../src/concepts/2/store.ts"));
  expect(prefs.get("settings")).toEqual({ captions: "ja" });
  expect(prefs.get("finder")).toBe("list");
  expect(prefs.get("lang")).toBe("en");
});

test("falls back on corrupt or unsupported records and keeps working when storage is denied", async () => {
  localStorage.setItem(KEY, "{broken");
  localStorage.setItem(OLD_SETTINGS, JSON.stringify(["not a settings object"]));
  let { prefs, readStored } = await import("../../src/concepts/2/store.ts");
  expect(readStored(KEY)).toBeNull();
  expect(prefs.get("settings")).toEqual({});

  localStorage.setItem(KEY, JSON.stringify({ v: 9, settings: { speed: 9 } }));
  localStorage.setItem(OLD_SETTINGS, JSON.stringify({ captions: "ja" }));
  vi.resetModules();
  ({ prefs } = await import("../../src/concepts/2/store.ts"));
  expect(prefs.get("settings")).toEqual({ captions: "ja" });

  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Storage denied", "SecurityError"); });
  prefs.set("finder", "list");
  expect(prefs.get("finder")).toBe("list");
  expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ v: 9, settings: { speed: 9 } });
});
