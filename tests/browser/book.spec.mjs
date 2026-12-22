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
