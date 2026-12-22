import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";

for (const [width, height] of [[1490, 1150], [390, 844]]) {
  test(`at ${width} wide, pressing a wall label slides to it without coming closer`, async ({ page, baseURL: origin }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${origin}/gallery/ume/mitsumori-ume?lang=en`);
    await page.locator("#name b").waitFor();
    const box = (selector) => page.locator(selector).boundingBox();
    const frame = await box(".work.is-faced"), label = await box(".label.near");
    if (width > 720) assert.ok(frame.x >= 0 && label.x + label.width <= width, "both fit when the window can hold them");
    await page.keyboard.press("l");
    const read = await box(".label.near");
    assert.ok(read.x >= 0 && read.x + read.width <= width, "the label is all in view");
    assert.equal(Math.round((await box(".work.is-faced")).width), Math.round(frame.width));
    await page.keyboard.press("l");
    assert.equal(Math.round((await box(".work.is-faced")).x), Math.round(frame.x));
  });
}
