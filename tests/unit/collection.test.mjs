// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const BOOK = "hyakumon.book";
const LIKES = "hyakumon.likes";

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  localStorage.clear();
  history.replaceState(null, "", "/?lang=en");
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("keeps and removes crests through their ribbon buttons, in the order saved", async () => {
  const old = { id: "gosan-no-kiri", at: "2025-01-02T03:04:05.000Z" };
  localStorage.setItem(BOOK, JSON.stringify([old, null, { id: 7 }, { id: "kikyo", at: 7 }]));
  const { book, keepButton } = await import("../../src/concepts/2/core.ts");
  vi.useFakeTimers({ toFake: ["Date"] });
  const today = new Date("2025-03-04T05:06:07.000Z");
  vi.setSystemTime(today);
  const ribbon = keepButton("ura-yamabuki");
  const oldRibbon = keepButton(old.id);
  document.body.append(ribbon, oldRibbon);
  const listener = vi.fn();
  book.on(listener);
  expect(book.list()).toEqual([old, { id: "kikyo" }]);
  expect(oldRibbon.getAttribute("aria-pressed")).toBe("true");
  expect(ribbon.getAttribute("aria-label")).toBe("Keep in your crest book");

  ribbon.click();
  expect(ribbon.getAttribute("aria-pressed")).toBe("true");
  expect(JSON.parse(localStorage.getItem(BOOK))).toEqual([old, { id: "kikyo" }, { id: "ura-yamabuki", at: today.toISOString() }]);
  expect(listener).toHaveBeenLastCalledWith("ura-yamabuki", true);

  oldRibbon.click();
  expect(listener).toHaveBeenLastCalledWith(old.id, false);
  expect(oldRibbon.getAttribute("aria-pressed")).toBe("false");
  vi.resetModules();
  const reloaded = (await import("../../src/concepts/2/core.ts")).book;
  expect(reloaded.list().map(({ id }) => id)).toEqual(["kikyo", "ura-yamabuki"]);
});

test("likes are deduplicated, independent of bookmarks, and count only when known", async () => {
  localStorage.setItem(LIKES, JSON.stringify(["kikyo", "kikyo", 2]));
  const { book, likeButton, likes } = await import("../../src/concepts/2/core.ts");
  const button = likeButton("kikyo");
  document.body.append(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.querySelector(".like-n").hidden).toBe(true);
  expect(likes.list()).toEqual(["kikyo"]);
  expect(book.has("kikyo")).toBe(false);

  likes.counts.set("kikyo", 0);
  await likes.readRoom(["kikyo"]);
  expect(button.querySelector(".like-n").hidden).toBe(false);
  button.click();
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.querySelector(".like-n").textContent).toBe("0");
  expect(JSON.parse(localStorage.getItem(LIKES))).toEqual([]);
  button.click();
  expect(button.querySelector(".like-n").textContent).toBe("1");
  expect(JSON.parse(localStorage.getItem(LIKES))).toEqual(["kikyo"]);
  expect(localStorage.getItem(BOOK)).toBeNull();
});

test("settings ignore invalid saved values and write only preferences the visitor chose", async () => {
  localStorage.setItem("hyakumon.prefs", JSON.stringify({ v: 1, settings: { speed: "fast", guides: false } }));
  const { createSettings } = await import("../../src/concepts/2/core.ts");
  const settings = createSettings();
  const listener = vi.fn();
  settings.on(listener);
  expect(settings.get()).toMatchObject({ speed: 1, guides: false, fill: true, captions: "en" });
  settings.set("speed", "quick");
  expect(listener).not.toHaveBeenCalled();
  settings.set("speed", 2);
  expect(listener).toHaveBeenCalledWith("speed", 2);
  expect(JSON.parse(localStorage.getItem("hyakumon.prefs"))).toEqual({ v: 1, settings: { speed: 2, guides: false } });
});

test("closing a crest address restores the underlying search and its language", async () => {
  const { cover, recover, setPage, uncover } = await import("../../src/concepts/2/core.ts");
  const historyLength = history.length;
  setPage("/search?q=Kerria", true);
  expect(history.length).toBe(historyLength + 1);
  const poster = cover("ura-yamabuki");
  expect(location.pathname + location.search).toBe("/mon/885/ura-yamabuki?lang=en");
  const focus = cover("gosan-no-kiri");
  recover(poster, "kikyo");
  expect(location.pathname).toMatch(/\/gosan-no-kiri$/);
  uncover(focus);
  expect(location.pathname).toMatch(/\/kikyo$/);
  uncover(poster);
  expect(location.pathname + location.search).toBe("/search?q=Kerria&lang=en");
  expect(history.length).toBe(historyLength + 1);
});

test("the directory remembers its view and distinguishes typing, submitting and opening a result", async () => {
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
  });
  const { loadCatalogue, mountFinder } = await import("../../src/concepts/2/core.ts");
  const dialog = document.createElement("dialog");
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  document.body.append(dialog);
  const onGo = vi.fn();
  const onSearch = vi.fn();
  const finder = mountFinder(dialog, loadCatalogue(), {
    galleryTags: () => [],
    onGo,
    onSearch,
  });
  finder.open();
  expect(dialog.querySelector("[data-view=sign]").getAttribute("aria-pressed")).toBe("true");
  dialog.querySelector("[data-view=list]").click();
  expect(JSON.parse(localStorage.getItem("hyakumon.prefs")).finder).toBe("list");
  expect(dialog.querySelector("[data-view=list]").getAttribute("aria-pressed")).toBe("true");

  const input = dialog.querySelector("input[type=search]");
  input.value = " no-such-crest-000 ";
  input.dispatchEvent(new Event("input"));
  expect(onSearch).toHaveBeenLastCalledWith(" no-such-crest-000 ", false);
  expect(dialog.querySelector(".finder-lead").textContent).toBe("Crests found: 0");
  expect(dialog.querySelectorAll(".crests .row")).toHaveLength(0);

  input.value = "裏山吹";
  input.dispatchEvent(new Event("input"));
  expect(onSearch).toHaveBeenLastCalledWith("裏山吹", false);
  expect(dialog.querySelector(".crests .row .row-ja rt").textContent).toBe("うらやまぶき");
  input.form.dispatchEvent(new Event("submit", { cancelable: true }));
  expect(onSearch).toHaveBeenLastCalledWith("裏山吹", true);
  dialog.querySelector('.row[data-go="yamabuki/ura-yamabuki"]').dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
  expect(onGo).toHaveBeenCalledWith("yamabuki/ura-yamabuki");
  expect(dialog.open).toBe(false);
});

test("reduced motion shows the finished crest and can show or remove its construction guides", async () => {
  const { createSettings, Player } = await import("../../src/concepts/2/core.ts");
  const host = document.createElement("div");
  const caption = vi.fn();
  const player = new Player(host, "gosan-no-kiri", createSettings(), caption);
  expect(await player.showConstruction(true)).toBe(false);
  await player.play();
  expect(player.state).toBe("still");
  expect(host.querySelector("svg")).not.toBeNull();
  expect(host.classList.contains("anticipate")).toBe(false);
  expect(caption).toHaveBeenCalledWith(null);

  const finished = host.innerHTML;
  expect(await player.showConstruction(true)).toBe(true);
  expect(player.state).toBe("construction");
  expect(host.innerHTML).not.toBe(finished);

  vi.useFakeTimers();
  const remove = player.showConstruction(false);
  await vi.runAllTimersAsync();
  await expect(remove).resolves.toBe(true);
  expect(player.state).toBe("still");
  expect(host.innerHTML).toBe(finished);
});
