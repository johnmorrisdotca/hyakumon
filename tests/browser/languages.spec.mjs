import assert from "node:assert/strict";
import { expect, test } from "./fixtures.mjs";

const wordFiles = (page) => {
  const seen = [];
  page.on("request", (request) => {
    const code = /\/i18n\/(en|ja|de|fr|es|ko|zh-Hans|zh-Hant)\.js$/.exec(new URL(request.url()).pathname)?.[1];
    if (code) seen.push(code);
  });
  return seen;
};

test.describe("a Japanese browser", () => {
  test.use({ locale: "ja-JP" });

  test("stays at the address it asked for, is offered its own language once, and loads one language's words", async ({ page, baseURL: origin }) => {
    const words = wordFiles(page);
    await page.goto(`${origin}/gallery/aoi/mitsuba-aoi`);
    const offer = page.locator(".offer a");
    await expect(offer).toHaveText("このページを日本語で読む");
    assert.equal(await offer.getAttribute("lang"), "ja");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.deepEqual(words, ["en"]);
    words.length = 0;
    await offer.click();
    await page.waitForURL(`${origin}/ja/gallery/aoi/mitsuba-aoi`);
    await page.locator(".work.is-faced").waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "ja");
    assert.deepEqual(words, ["ja"]);
    assert.equal(await page.locator(".offer").count(), 0);
    // the choice stops the offer, and moves nobody
    await page.goto(`${origin}/gallery/aoi/mitsuba-aoi`);
    await page.locator(".work.is-faced").waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal(await page.locator(".offer").count(), 0);
  });

  test("is offered nothing on a Japanese address", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/ja/book`);
    await page.locator(".book-empty").waitFor();
    assert.equal(await page.locator(".offer").count(), 0);
    assert.equal(await page.locator(".site-header [aria-current=page]").getAttribute("href"), "/ja/book");
  });

  test("on a phone the offer takes its own line above the header and the poster", async ({ page, baseURL: origin }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [path, below] of [["/", ".p-top"], ["/gallery/aoi/mitsuba-aoi", "#bar .brand"], ["/mon/885/ura-yamabuki", ".crest-poster .p-top"], ["/book", ".site-header .brand"], ["/today", ".site-header .brand"], ["/building", ".site-header .brand"]]) {
      await page.goto(`${origin}${path}`);
      const line = await page.locator(".offer").boundingBox();
      await expect.poll(async () => (await page.locator(below).first().boundingBox()).y, { message: path }).toBeGreaterThanOrEqual(line.y + line.height);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
    }
  });
});

test("the picker goes to the same page in the chosen language", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/search?q=yamabuki`);
  await page.locator("#finder[open] .crests .row").first().waitFor();
  await page.keyboard.press("Escape");
  await page.locator("[data-lang-button]:visible").first().click();
  await page.locator('#langs [data-code="de"]').click();
  await page.waitForURL(/\/de(\/|\?|$)/);
  assert.equal(await page.locator("html").getAttribute("lang"), "de");
});

test("every page says its language before any script runs, and links stay in it", async ({ browser, baseURL: origin }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const [path, lang, canonical, named] of [["/", "en", "/", 9], ["/de", "de", "/de", 9], ["/ko/today", "ko", "/ko/today", 9], ["/ja/mon/885/ura-yamabuki", "ja", "/ja/mon/885/ura-yamabuki", 3], ["/fr/gallery/aoi", "fr", "/fr", 9]]) {
    await page.goto(`${origin}${path}`);
    assert.equal(await page.locator("html").getAttribute("lang"), lang, path);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), `https://hyakumon.com${canonical}`, path);
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), named, path);
  }
  await page.goto(`${origin}/de`);
  assert.equal(await page.locator("#open-book").getAttribute("href"), "/de/book");
  assert.equal(await page.locator("#home").getAttribute("href"), "/de");
  await context.close();
  assert.equal((await (await fetch(`${origin}/en/book`)).status), 404);
  assert.equal((await (await fetch(`${origin}/xx/gallery/aoi`)).status), 404);
});
