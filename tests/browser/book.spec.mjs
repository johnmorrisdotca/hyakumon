import assert from "node:assert/strict";
import { expect, test } from "./fixtures.mjs";

test("My book is a page: kept crests by chapter, their poster and back, and the way to the wall", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/gallery/aoi/mitsuba-aoi?lang=en`);
  await page.locator("#keep-slot button").click();
  await page.locator("#open-book").click();
  await page.waitForURL(/\/book\?lang=en$/);
  assert.equal(await page.locator(".site-header [aria-current=page]").getAttribute("href"), "/book?lang=en");
  assert.equal(await page.locator(".book-page .entry").count(), 1);
  assert.equal(await page.locator(".book-page [data-chapter][aria-pressed=true]").count(), 1);
  await page.locator(".book-page [data-poster]").click();
  await page.locator("#xposter .p-tools").waitFor();
  await page.keyboard.press("Escape");
  await expect(page.locator("#xposter")).toBeHidden();
  await page.waitForURL(/\/book\?lang=en$/);
  await page.locator(".book-page .entry").press("Enter");
  await page.waitForURL(/\/gallery\/aoi\/mitsuba-aoi/);
  await page.locator("#keep-slot button[aria-pressed=true]").click();
  await page.goBack();
  await page.locator(".book-page .book-empty").waitFor();
});

test("an old #book address opens the page", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/#book`);
  await page.waitForURL(/\/book$/);
  await page.locator(".book-page .book-empty").waitFor();
});

for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]])
  test(`with no crest kept, My book is as wide in the gallery as on the other pages: ${name}`, async ({ page, baseURL: origin }) => {
    await page.setViewportSize(viewport);
    const width = async (path) => {
      await page.goto(`${origin}${path}?lang=en`);
      const button = page.locator('a.tool[href^="/book"]');
      await button.waitFor();
      return (await button.boundingBox()).width;
    };
    const elsewhere = await width("/today");
    await expect.poll(() => width("/gallery/kabuto/kashidate-kabuto")).toBeCloseTo(elsewhere, 0);
  });
