import { expect, test } from "./fixtures.mjs";

test("the directory opens the hall and each plaque opens its recorded crests", async ({ page }) => {
  await page.goto("/directory");
  await page.locator(".finder-kamei").click();
  await expect(page).toHaveURL(/\/kamei$/);
  const plaques = page.locator(".kamei-grid a");
  await expect(plaques).toHaveCount(216);
  await expect(plaques.locator("rt")).toHaveCount(216);
  await expect(plaques.locator('[lang="ja-Latn"]')).toHaveCount(216);
  await expect(plaques.locator(".kamei-coming")).toHaveCount(20);
  const first = plaques.first();
  await expect(first.locator("rt")).toHaveText("さとう");
  await expect(first.locator('[lang="ja-Latn"]')).toHaveText("Satō");
  await expect(first.locator('[data-crest="sagari-fuji"] svg')).toBeVisible();
  await first.click();
  await expect(page).toHaveURL(/\/kamei\/1\/sato$/);
  await expect(page.locator("h1 rt")).toHaveText("さとう");
  await expect(plaques).toHaveCount(2);
  await expect(plaques.first()).toHaveAttribute("href", /^\/mon\/\d+\/sagari-fuji$/);
  await expect(plaques.last()).toHaveAttribute("href", /^\/mon\/\d+\/genji-guruma$/);
});

test("a Japanese name opens its numbered page with an empty frame on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ja/kamei/安田");
  await expect(page).toHaveURL(/\/ja\/kamei\/89\/yasuda$/);
  await expect(page.locator(".kamei-frame")).toBeEmpty();
  await expect(page.locator(".kamei-coming")).toHaveText("準備中");
  await page.locator(".header-back").click();
  await expect(page.locator(".kamei-grid a").last()).toHaveAttribute("href", "/ja/kamei/216/kuwabara");
  await expect(page.locator('a[href="/ja/kamei/89/yasuda"] .kamei-frame')).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("the plan and the surname page keep the visitor's language", async ({ page }) => {
  await page.goto("/fr/building");
  await page.locator(".building-kamei").click();
  await expect(page.locator("h1")).toHaveText("Salle des noms");
  await page.locator(".kamei-grid a").first().click();
  await expect(page).toHaveURL(/\/fr\/kamei\/1\/sato$/);
  await expect(page.locator(".kamei-grid a").first()).toHaveAttribute("href", /^\/fr\/mon\/\d+\/sagari-fuji$/);
});
