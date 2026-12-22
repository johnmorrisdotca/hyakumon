// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  localStorage.clear();
});

test("every page's header carries the same links and marks the current page", async () => {
  const { siteHeader, mountPageSignIn } = await import("../../src/concepts/2/header.ts");
  const header = document.createElement("header");
  header.innerHTML = siteHeader("plan");
  expect([...header.querySelectorAll("a.tool")].map((link) => link.getAttribute("href"))).toEqual(["/book", "/directory", "/building", "/today"]);
  expect(header.querySelector("[aria-current]").getAttribute("href")).toBe("/building");
  expect(header.querySelector("[data-signin]")).not.toBeNull();
  expect(header.querySelector("[data-lang-button]")).not.toBeNull();

  document.body.replaceChildren(header);
  HTMLDialogElement.prototype.showModal = vi.fn();
  mountPageSignIn();
  header.querySelector("[data-signin]").click();
  await vi.waitFor(() => expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled());
});

test("reset forgets every chosen setting and tells listeners what changed", async () => {
  const { createSettings } = await import("../../src/concepts/2/core.ts");
  const settings = createSettings();
  expect(settings.isDefault()).toBe(true);
  settings.set("guides", false);
  expect(settings.isDefault()).toBe(false);
  const listener = vi.fn();
  settings.on(listener);
  settings.reset();
  expect(listener).toHaveBeenCalledExactlyOnceWith("guides", true);
  expect(settings.isDefault()).toBe(true);
});
