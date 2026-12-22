import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";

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
