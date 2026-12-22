import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";

test("a legend button lights its kind on the plan, and pressing it again clears it", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/building?lang=en`);
  const stairs = page.locator('[data-legend="core"]');
  await stairs.click();
  assert.equal(await stairs.getAttribute("aria-pressed"), "true");
  assert.ok((await page.locator(".map-lit > *").count()) > 0);
  await page.locator('[data-legend="garden"]').click();
  assert.equal(await stairs.getAttribute("aria-pressed"), "false");
  await page.locator('[data-legend="garden"]').click();
  assert.equal(await page.locator(".map-marking").count(), 0);
});

test("the plan's search goes to a gallery by number, family or crest", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/building?lang=en`);
  const field = page.locator(".building-search input");
  for (const [query, name, floor] of [["15", /015/, "2F"], ["kiri", /016/, "2F"], ["桔梗", /014/, "1F"], ["gosan-no-kiri", /016/, "2F"], ["016-01", /016/, "2F"]]) {
    await field.fill(query);
    await page.locator("[data-hit]", { hasText: name }).first().waitFor();
    await field.press("Enter");
    await page.locator(".map-pop h3").waitFor();
    assert.match(await page.locator(".map-pop-code").textContent(), name);
    assert.equal(await page.locator('[data-floor][aria-pressed="true"]').textContent(), floor, query);
  }
});
