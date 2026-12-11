import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";
import { empty } from "../concepts/2/data/book-families.js";

const port = Number(process.argv[2]);
if (![8480, 8481, 8482, 8483, 8484, 8485].includes(port)) throw new Error("Name a port from 8480 to 8485");
if (!process.env.BROWSER_MODULE) throw new Error("Set BROWSER_MODULE to the local browser test module");
const listener = spawnSync("lsof", [`-iTCP:${port}`, "-sTCP:LISTEN"]);
if (listener.status !== 1) throw new Error(`Could not confirm port ${port} is free`);
const { chromium } = await import(pathToFileURL(process.env.BROWSER_MODULE));
const publicDir = fileURLToPath(new URL("../public", import.meta.url));
const server = await serve(publicDir, port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

try {
  browser = await chromium.launch();
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await Promise.all([["desktop", desktop], ["phone", phone]].map(async ([name, page]) => {
    await page.goto(`${origin}/building?lang=en`);
    await page.locator(".building-plan").waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".building-header")).display === "flex");
    await page.screenshot({ path: fileURLToPath(new URL(`../concepts/shots/building-${name}.png`, import.meta.url)), fullPage: true });
    assert.equal(await page.locator(".building-floors button").count(), 10);
    assert.deepEqual(await page.locator(".building-coverage dd").allTextContents(), ["1,112", "0", "128", String(empty.length)]);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }));
  await desktop.getByRole("button", { name: "Floor 10", exact: true }).click();
  assert.equal(await desktop.locator(".building-floors [aria-pressed=true]").textContent(), "10F");
  assert((await desktop.locator(".building-plan .map-hit").count()) > 0, "Tower rooms are hit targets");
  const frames = [];
  for (const floor of [1, 3, 5, 10]) {
    await desktop.getByRole("button", { name: `Floor ${floor}`, exact: true }).click();
    frames.push(await desktop.locator(".building-plan").getAttribute("viewBox"));
  }
  assert.equal(new Set(frames).size, 1, "Every floor shares one scale and frame");
  await desktop.getByRole("button", { name: "Floor 1", exact: true }).click();
  await desktop.locator(".building-plan .map-hit-cafe").first().hover();
  await desktop.locator(".map-pop").waitFor({ state: "visible" });
  assert.match(await desktop.locator(".map-pop").textContent(), /Mon Café/);
  await desktop.keyboard.press("Escape");
  await desktop.locator(".map-pop").waitFor({ state: "hidden" });
  await desktop.getByRole("button", { name: "Floor 5", exact: true }).click();
  await desktop.locator(".building-plan .map-hit-tower").first().focus();
  await desktop.locator(".map-pop").waitFor({ state: "visible" });
  assert((await desktop.locator(".map-pop .map-marks > *").count()) > 0, "A tower popup shows crest thumbnails");
  await desktop.keyboard.press("Escape");
  await desktop.goto(`${origin}/gallery/kiri/gosan-no-kiri?lang=en`);
  await desktop.locator("#room-plan").waitFor();
  await desktop.locator("#room-plan").click();
  await desktop.locator(".map-here").waitFor();
  assert.equal(await desktop.locator(".building-plan > :last-child").getAttribute("class"), "map-here", "The marker is the last drawn layer");
  assert.equal(await desktop.getByRole("link", { name: "Back to the gallery" }).getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=en");
  await desktop.getByRole("link", { name: "Back to the gallery" }).click();
  await desktop.locator("#room-plan").waitFor();
  await desktop.locator("#open-finder").click();
  await desktop.locator("#finder").getByRole("link", { name: "Museum plan" }).click();
  await desktop.locator(".map-here").waitFor();
  await desktop.goto(`${origin}/tower/9?lang=en`);
  await desktop.locator("#room-plan").waitFor();
  await desktop.keyboard.press("PageUp");
  await desktop.waitForURL(/\/tower\/10(?:\/|\?|$)/);
  for (const [lang, title] of [["ja", "館内図"], ["fr", "Plan du musée"], ["zh-Hans", "馆内导览图"]]) {
    await phone.goto(`${origin}/building?lang=${lang}`);
    await phone.locator(".building-plan").waitFor();
    await phone.waitForFunction(() => getComputedStyle(document.querySelector(".building-header")).display === "flex");
    assert.equal(await phone.locator(".building-title h1").textContent(), title);
    const overflowing = await phone.evaluate(async () => {
      await document.fonts.ready;
      const labels = document.querySelectorAll(".building-title > *, .building-drawing-head > *, .building-legend span, .building-side h2, .building-coverage dt");
      return [document.documentElement, ...labels]
        .filter((element) => element.scrollWidth > element.clientWidth)
        .map((element) => element === document.documentElement ? "page" : element.textContent);
    });
    assert.deepEqual(overflowing, [], `${lang} labels fit the phone layout`);
    if (port === 8480) {
      await phone.screenshot({ path: fileURLToPath(new URL(`../concepts/shots/building-words-${lang}.png`, import.meta.url)), fullPage: true });
    }
  }
  console.log("Desktop and phone building views saved. Floors, coverage, links, Tower walk and localized phone layouts verified.");
} finally {
  await browser?.close();
  server.close();
}
