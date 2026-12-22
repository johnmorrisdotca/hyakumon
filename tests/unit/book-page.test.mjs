// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {} }));
  localStorage.clear();
});

test("My book shows each kept crest under its chapter, with the shared header", async () => {
  localStorage.setItem("hyakumon.book", JSON.stringify([{ id: "mitsuba-aoi" }, { id: "gosan-no-kiri" }]));
  history.replaceState(null, "", "/book?lang=en");
  document.body.innerHTML = `<section id="xposter" hidden></section><section id="focus" hidden></section><dialog id="photo"></dialog><div id="toast" hidden></div><dialog id="langs"></dialog><dialog id="signin"></dialog>`;
  await import("../../src/concepts/2/book-page.ts");
  expect(document.querySelector(".site-header [aria-current]").getAttribute("href")).toBe("/book?lang=en");
  expect(document.querySelectorAll(".book-page .entry")).toHaveLength(2);
  expect([...document.querySelectorAll("[data-chapter] i")].map((count) => count.textContent).filter((n) => n !== "·")).toEqual(["2"]);
});
