import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";
import works from "../../src/concepts/2/works.ts";

for (const [width, height] of [[1280, 800], [390, 844]]) {
  const phone = width < 720;
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: "no-preference" });
    test("the entrance draws and the works catalogue links to the published demos", async ({ page, baseURL: origin }) => {
      await page.goto(`${origin}/?lang=en`);
      await page.waitForFunction(() => document.querySelector("#splash-crest svg")?.getAnimations({ subtree: true })
        .some((animation) => animation.playState === "running" && animation.currentTime > 250));
      const note = page.locator("#splash-note");
      assert.equal(await note.textContent(), "");
      assert.equal(await note.isVisible(), false);
      assert(await page.locator("#splash .poster").evaluate((node) => node.scrollWidth <= node.clientWidth));
      await note.locator("[lang=ja]").waitFor();

      await page.goto(`${origin}/mon/hidari-mitsu-tomoe?lang=en`);
      await page.locator(".crest-poster .p-note span").waitFor();

      await page.goto(`${origin}/works?lang=en`);
      const collection = page.locator(".collection");
      await collection.waitFor();
      const entries = works.flatMap((group) => group.works);
      assert.equal(await collection.locator("header small").textContent(), `${entries.length} open-source projects`);
      assert.deepEqual(await collection.locator("section h3 small").allTextContents(), works.map((group) => String(group.works.length)));
      for (const name of ["nanori", "rest-in-pieces", "koyomi-calendars", "meigen-sports", "fuda-cards", "kazoku-ui", "hako-devices"]) {
        const entry = entries.find((work) => work.name === name);
        const row = collection.locator(".exhibit").filter({ has: page.getByRole("heading", { name: entry.title ?? name, exact: true }) });
        assert.equal(await row.getByRole("link", { name: "Demo", exact: true }).getAttribute("href"), entry.demo);
      }
    });
  });
}
