import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";
import catalogue from "../../src/concepts/2/catalogue.ts";
import { empty } from "../../src/concepts/2/data/book-families.ts";

const crests = Object.values(catalogue.crests);

async function checkPlan(page) {
  await page.goto("/building?lang=en");
  await page.locator(".building-plan").waitFor();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".building-header")).display === "flex");
  assert.equal(await page.locator(".building-floors button").count(), 10);
  assert.deepEqual(await page.locator(".building-coverage dd").allTextContents(), [crests.length.toLocaleString("en-US"), "0", String(crests.filter((crest) => crest[7] === "variant").length), String(empty.length)]);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the wheel scrolls the page to the bottom of the plan", async ({ page }) => {
    await checkPlan(page);
    await page.locator(".building-drawing-head").hover();
    await page.mouse.wheel(0, 5000);
    await page.waitForFunction(() => document.querySelector(".building-plan").getBoundingClientRect().bottom <= innerHeight);
  });

  test("the plan links to exhibits, shows all floors and supports the tower walk", async ({ page, baseURL: origin }) => {
    await checkPlan(page);
    await page.getByRole("button", { name: "10F · Floor 10", exact: true }).click();
    assert.equal(await page.locator(".building-floors [aria-pressed=true]").textContent(), "10F");
    assert((await page.locator(".building-plan .map-hit").count()) > 0, "Tower rooms are hit targets");
    const frames = [];
    for (const floor of [1, 3, 5, 10]) {
      await page.getByRole("button", { name: `${floor}F · Floor ${floor}`, exact: true }).click();
      frames.push(await page.locator(".building-plan").getAttribute("viewBox"));
    }
    assert.equal(new Set(frames).size, 1, "Every floor shares one scale and frame");
    await page.getByRole("button", { name: "1F · Floor 1", exact: true }).click();
    const cafe = page.getByRole("button", { name: "Mon Café" });
    await cafe.hover();
    await page.locator(".map-pop").waitFor({ state: "visible" });
    assert.match(await page.locator(".map-pop").textContent(), /Mon Café/);
    const pass = (stay) => page.evaluate((stay) => {
      const far = document.querySelector(".building-plan a.map-hit");
      const card = document.querySelector(".map-pop");
      far.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      if (stay) return;
      far.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: card }));
      card.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse", relatedTarget: far }));
    }, stay);
    await pass(false);
    await page.waitForTimeout(400);
    assert.match(await page.locator(".map-pop").textContent(), /Mon Café/, "Crossing another room on the way to the card keeps the card");
    await pass(true);
    await page.waitForFunction(() => !document.querySelector(".map-pop").textContent.includes("Mon Café"));
    await cafe.click();
    assert.match(await page.locator(".map-pop").textContent(), /Mon Café/);
    await pass(true);
    await page.waitForTimeout(400);
    assert.match(await page.locator(".map-pop").textContent(), /Mon Café/, "A clicked room keeps its card while the pointer passes over others");
    await page.keyboard.press("Escape");
    await page.locator(".map-pop").waitFor({ state: "hidden" });
    await cafe.focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#map-room").inputValue(), await cafe.getAttribute("data-map-room"));
    await page.getByRole("button", { name: "5F · Floor 5", exact: true }).click();
    await page.locator(".building-plan .map-hit-tower").first().focus();
    await page.locator(".map-pop").waitFor({ state: "visible" });
    assert((await page.locator(".map-pop .map-marks > *").count()) > 0, "A tower popup shows crest thumbnails");
    await page.keyboard.press("Escape");
    await page.goto(`${origin}/gallery/kiri/gosan-no-kiri?lang=en`);
    await page.locator("#room-plan").waitFor();
    await page.locator("#room-plan").click();
    await page.locator(".map-here").waitFor();
    assert.equal(await page.locator(".building-plan > :last-child").getAttribute("class"), "map-here", "The marker is the last drawn layer");
    assert.equal(await page.getByRole("link", { name: "Back to the gallery" }).getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=en");
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await page.locator("#room-plan").waitFor();
    await page.locator("#open-finder").click();
    await page.locator("#finder").getByRole("link", { name: "Museum plan" }).click();
    await page.locator(".map-here").waitFor();
    await page.goto(`${origin}/tower/9?lang=en`);
    await page.locator("#room-plan").waitFor();
    await page.keyboard.press("PageUp");
    await page.waitForURL(/\/tower\/10(?:\/|\?|$)/);
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the plan and its localized labels fit on a phone", async ({ page, baseURL: origin }) => {
    await checkPlan(page);
    for (const [lang, title] of [["ja", "館内図"], ["fr", "Plan du musée"], ["zh-Hans", "馆内导览图"]]) {
      await page.goto(`${origin}/building?lang=${lang}`);
      await page.locator(".building-plan").waitFor();
      await page.waitForFunction(() => getComputedStyle(document.querySelector(".building-header")).display === "flex");
      assert.equal(await page.locator(".building-title h1").textContent(), title);
      const overflowing = await page.evaluate(async () => {
        await document.fonts.ready;
        const labels = document.querySelectorAll(".building-title > *, .building-drawing-head > *, .building-legend button, .building-side h2, .building-coverage dt");
        return [document.documentElement, ...labels]
          .filter((element) => element.scrollWidth > element.clientWidth)
          .map((element) => element === document.documentElement ? "page" : element.textContent);
      });
      assert.deepEqual(overflowing, [], `${lang} labels fit the phone layout`);
    }
  });
});
