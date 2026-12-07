import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";

const port = Number(process.argv[2]);
if (![8930, 8931, 8932].includes(port)) throw new Error("Name a port from 8930 to 8932");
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
    assert.deepEqual(await page.locator(".building-coverage dd").allTextContents(), ["1,003", "0", "92"]);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }));
  await desktop.getByRole("button", { name: "Floor 10", exact: true }).click();
  assert.equal(await desktop.locator(".map-tower .map-code").textContent(), "10F");
  await desktop.goto(`${origin}/gallery/kiri/gosan-no-kiri?lang=en`);
  await desktop.locator("#room-plan").waitFor();
  await desktop.locator("#room-plan").click();
  await desktop.locator(".map-here").waitFor();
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
    if (port === 8930) {
      await phone.screenshot({ path: fileURLToPath(new URL(`../concepts/shots/building-words-${lang}.png`, import.meta.url)), fullPage: true });
    }
  }
  console.log("Desktop and phone building views saved. Floors, coverage, links, Tower walk and localized phone layouts verified.");
} finally {
  await browser?.close();
  server.close();
}
