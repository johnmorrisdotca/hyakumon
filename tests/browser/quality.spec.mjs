import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures.mjs";

const pages = [
  { name: "entrance", path: "/", ready: "#splash-crest svg", screenshot: true },
  { name: "gallery", path: "/gallery/kiri/gosan-no-kiri", ready: ".work.is-faced .crest svg", screenshot: true },
  { name: "crest poster", path: "/mon/885/ura-yamabuki", ready: ".crest-poster .sun svg", screenshot: true },
  { name: "museum plan", path: "/building", ready: ".building-plan", screenshot: true },
  { name: "crest book", path: "/book", ready: ".book-page .book-empty" },
  { name: "directory", path: "/directory", ready: "#finder[open] .board" },
  { name: "Hall of Names", path: "/kamei", ready: ".kamei-grid a" },
  { name: "surname", path: "/kamei/1/sato", ready: ".kamei-grid a" },
  { name: "search", path: "/search?q=yamabuki", ready: "#finder[open] .crests .row" },
  { name: "today", path: "/today", ready: ".today-calendar svg" },
  { name: "credits", path: "/credits", ready: "#page[open] h2" },
  { name: "other works", path: "/works", ready: ".collection .exhibit" },
];

for (const { name, path, ready, screenshot } of pages) {
  test.describe(name, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date("2026-12-01T03:00:00Z"));
      await page.goto(path);
      await expect(page.locator(ready).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
    });

    test("meets automated accessibility checks", async ({ page }, testInfo) => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      if (violations.length) {
        await testInfo.attach("axe violations", { body: JSON.stringify(violations, null, 2), contentType: "application/json" });
      }
      expect(violations.map(({ id, nodes }) => ({ id, affectedElements: nodes.length, firstTarget: nodes[0].target }))).toEqual([]);
    });

    if (screenshot) {
      test("matches its reference screenshot", async ({ page }) => {
        await expect(page).toHaveScreenshot(`${name.replaceAll(" ", "-")}.png`);
      });
    }
  });
}
