import assert from "node:assert/strict";
import { expect, test } from "./fixtures.mjs";

test("the language box opens with its flags drawn at their own size", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/directory?lang=en`);
  await page.locator("#finder[open]").waitFor();
  await page.locator(".finder-close").click();
  const sizes = () => page.locator("#langs hata-flag").evaluateAll((flags) => flags.map((flag) => [flag.offsetWidth, flag.offsetHeight, Boolean(flag.querySelector("img"))]));
  await page.locator("[data-lang-button]:visible").first().click();
  await page.locator("#langs[open]").waitFor();
  assert.deepEqual(await sizes(), Array(8).fill([24, 18, true]));
});

test("the browser is told not to offer past entries in the search field", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/directory?lang=en`);
  assert.equal(await page.locator(".finder-search").getAttribute("autocomplete"), "off");
});

test("the directory's top bar is one height", async ({ page, baseURL: origin }) => {
  for (const [width, rows] of [[1440, 1], [390, 3]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/directory?lang=en`);
    await page.locator("#finder[open] .board").waitFor();
    const boxes = await page.locator("#finder").locator(".finder-head h2, .finder-search, .finder-form .btn, .views, .finder-links a, .finder-close").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()).map(({ top, height }) => [Math.round(top), Math.round(height)]));
    assert.deepEqual([...new Set(boxes.map(([, height]) => height))], [40], `${width} wide`);
    assert.equal(new Set(boxes.map(([top]) => top)).size, rows, `${width} wide`);
  }
});

test("the sign board has three columns when wide, then two, then one, and keys still reach a room", async ({ page, baseURL: origin }) => {
  for (const [width, columns] of [[1440, 3], [800, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/directory?lang=en`);
    await page.locator("#finder[open] .board").waitFor();
    const lefts = await page.locator(".wing:first-child .row.tag").evaluateAll((rows) => new Set(rows.map((row) => Math.round(row.getBoundingClientRect().left))).size);
    assert.equal(lefts, columns, `${width} wide`);
  }
  await page.locator(".wing:first-child .row.tag").first().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.locator("#finder[open]").waitFor({ state: "hidden" });
  await page.waitForURL(/\/gallery\//);
  await page.locator("#open-finder").click();
  await page.locator("#finder[open] .row.tag.here").first().waitFor();
});

test("the sign board, the search results and a wing's list have the same number of columns at every width", async ({ page, baseURL: origin }) => {
  const columns = (rows) => page.locator(rows).evaluateAll((nodes) => new Set(nodes.map((node) => Math.round(node.getBoundingClientRect().left))).size);
  for (const [width, expected] of [[1900, 3], [1440, 3], [900, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/directory?lang=en`);
    await page.locator('#finder[open] [data-view="sign"]').click();
    await expect.poll(() => columns(".wing:first-child .row"), `sign board, ${width} wide`).toBe(expected);
    await page.locator(".finder-search").fill("mitsu");
    await page.locator("#finder .register.crests").waitFor();
    await expect.poll(() => columns("#finder .register .row"), `search, ${width} wide`).toBe(expected);
    await page.locator('[data-view="list"]').click();
    await expect.poll(() => columns("#finder .register .row"), `wing list, ${width} wide`).toBe(expected);
  }
});

test("search also finds a crest by its gallery, its wing and what the package knows about it", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/directory?lang=en`);
  await page.locator("#finder[open] .row").first().waitFor();
  for (const [query, at] of [["葵", /hollyhock/i], ["植物紋", /hollyhock/i], ["tree", /./]]) {
    await page.locator(".finder-search").fill(query);
    await page.locator("#finder .register.crests .row", { hasText: at }).first().waitFor();
  }
  await page.locator(".finder-search").fill("zzqxv");
  await page.locator(".finder-lead", { hasText: /: 0$/ }).waitFor();
});

test("the way back to another language can be read from any language", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/gallery/aoi/mitsuba-aoi?lang=zh-TW`);
  const button = page.locator("#bar [data-lang-button]");
  await button.waitFor();
  assert.equal(await button.locator("span").textContent(), "ZH-TW");
  assert.equal(await button.locator("svg").isVisible(), true);
  assert.match(await button.getAttribute("aria-label"), /Language/);
  await button.click();
  await page.locator("#langs[open]").waitFor();
  assert.match(await page.locator("#langs h2").textContent(), /Language/);
  const names = await page.locator("#langs [role=radio]").allInnerTexts();
  for (const english of ["English", "Japanese", "Chinese (Simplified)", "Chinese (Traditional)", "German", "French", "Spanish", "Korean"]) {
    assert.ok(names.some((name) => name.includes(english)), english);
  }
});

test("the search hint fits its field on a phone in every language", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of ["en", "ja", "zh-Hans", "zh-Hant", "de", "fr", "es", "ko"]) {
    await page.goto(`/directory?lang=${lang}`);
    const field = page.locator(".finder-search");
    await expect(field).toBeVisible();
    const spare = await field.evaluate((input) => {
      const style = getComputedStyle(input);
      const pen = document.createElement("canvas").getContext("2d");
      pen.font = style.font;
      return input.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight) - pen.measureText(input.placeholder).width;
    });
    expect(spare, lang).toBeGreaterThan(0);
  }
});
