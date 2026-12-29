import { expect, test } from "./fixtures.mjs";

test("the directory opens the hall and each plaque opens its recorded crests", async ({ page }) => {
  await page.goto("/directory");
  await expect(page.locator("#finder[open] .board")).toBeVisible();
  await expect(page.locator(".finder-kamei")).toHaveAttribute("href", "/kamei");
  await page.locator('[data-view="list"]').click();
  await page.reload();
  await expect(page.locator('#finder[open] [data-view="list"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator(".finder-kamei").click();
  await expect(page).toHaveURL(/\/kamei$/);
  const plaques = page.locator(".kamei-grid a");
  await expect(plaques).toHaveCount(216);
  await expect(plaques.locator("rt")).toHaveCount(216);
  await expect(plaques.locator('[lang="ja-Latn"]')).toHaveCount(216);
  await expect(plaques.locator(".kamei-coming")).toHaveCount(36);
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
  await page.locator(".header-back").click();
  await page.locator('a[href="/kamei/3/nakamura"]').click();
  await expect(plaques).toHaveCount(3);
  await expect(plaques.nth(0)).toHaveAttribute("href", /^\/mon\/\d+\/katabami$/);
  await expect(plaques.nth(1)).toHaveAttribute("href", /^\/mon\/\d+\/goshichi-no-kiri$/);
  await expect(plaques.nth(2)).toHaveAttribute("href", /^\/mon\/\d+\/agari-fuji$/);
});

test("a Japanese name opens its numbered page with an empty frame on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ja/kamei/青山");
  await expect(page).toHaveURL(/\/ja\/kamei\/96\/aoyama$/);
  await expect(page.locator(".kamei-frame")).toBeEmpty();
  await expect(page.locator(".kamei-coming")).toHaveText("準備中");
  await page.locator(".header-back").click();
  await expect(page.locator(".kamei-grid a").last()).toHaveAttribute("href", "/ja/kamei/216/takayama");
  await expect(page.locator('a[href="/ja/kamei/96/aoyama"] .kamei-frame')).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("a malformed slug keeps the number and a malformed alias shows the missing name page", async ({ page }) => {
  await page.goto("/kamei/1/%FF");
  await expect(page).toHaveURL(/\/kamei\/1\/sato$/);
  await expect(page.locator("h1 rt")).toHaveText("さとう");
  await page.goto("/kamei/%FF");
  await expect(page.locator("h1")).toHaveText("Surname not found");
});

test("the plan and the surname page keep the visitor's language", async ({ page }) => {
  await page.goto("/fr/building");
  await page.locator(".building-kamei").click();
  await expect(page.locator("h1")).toHaveText("Salle des noms");
  await page.locator(".kamei-grid a").first().click();
  await expect(page).toHaveURL(/\/fr\/kamei\/1\/sato$/);
  await expect(page.locator(".kamei-grid a").first()).toHaveAttribute("href", /^\/fr\/mon\/\d+\/sagari-fuji$/);
});
