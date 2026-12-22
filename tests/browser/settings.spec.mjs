import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";

test.use({ reducedMotion: "no-preference" });

const keep = (page, settings) => page.addInitScript((value) => localStorage.setItem("hyakumon.prefs", value), JSON.stringify({ v: 1, settings }));

test("with guide lines hidden only the steps that draw are played and counted, and there is no construction button", async ({ page, baseURL: origin }) => {
  await keep(page, { guides: false, captions: "en", finish: "construction" });
  await page.goto(`${origin}/gallery/aoi/mitsuba-aoi?lang=en`);
  const caption = page.locator("#caption .cap-en");
  await caption.waitFor();
  assert.doesNotMatch(await caption.textContent(), /guide lines/i);
  assert.equal(await page.locator("#caption .cap-n").textContent().then((text) => text.split("/")[1]), "103");
  assert.equal(await page.locator("#show-construction").isVisible(), false);
  await page.keyboard.press("c");
  assert.equal(await page.locator("#show-construction").getAttribute("aria-pressed"), "false");
  await page.locator("#open-settings").click();
  assert.equal(await page.locator('#settings [data-name="finish"]').isVisible(), false);
  await page.locator('#settings [data-name="guides"] button').first().click();
  await page.locator("#show-construction").waitFor();
  await page.locator('#settings [data-name="finish"]').waitFor();
});
