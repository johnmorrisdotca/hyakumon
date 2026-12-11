import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";
import works from "../concepts/2/works.js";

const port = Number(process.argv[2]);
if (![8493, 8494].includes(port)) throw new Error("Name port 8493 or 8494");
if (!process.env.BROWSER_MODULE) throw new Error("Set BROWSER_MODULE to the local browser test module");
if (spawnSync("lsof", [`-iTCP:${port}`, "-sTCP:LISTEN"]).status !== 1) throw new Error(`Could not confirm port ${port} is free`);
const { chromium } = await import(pathToFileURL(process.env.BROWSER_MODULE));
const server = await serve(fileURLToPath(new URL("../public", import.meta.url)), port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

try {
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    const phone = width < 720;
    const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: "no-preference" });
    await page.goto(`${origin}/?lang=en`);
    await page.waitForFunction(() => document.querySelector("#splash-crest svg")?.getAnimations({ subtree: true })
      .some((animation) => animation.playState === "running" && animation.currentTime > 250));
    const note = page.locator("#splash-note");
    assert.equal(await note.textContent(), "");
    assert.equal(await note.isVisible(), false);
    assert(await page.locator("#splash .poster").evaluate((node) => node.scrollWidth <= node.clientWidth));
    await note.locator("[lang=ja]").waitFor();

    await page.goto(`${origin}/mon/hidari-mitsu-tomoe?lang=en`);
    await page.locator(".crest-poster .p-note span").waitFor();

    await page.goto(`${origin}/works?lang=en`);
    const collection = page.locator(".collection");
    await collection.waitFor();
    const entries = works.flatMap((group) => group.works);
    assert.equal(await collection.locator("header small").textContent(), `${entries.length} open-source projects`);
    assert.deepEqual(await collection.locator("section h3 small").allTextContents(), works.map((group) => String(group.works.length)));
    for (const name of ["nanori", "rest-in-pieces", "koyomi-calendars", "meigen-sports", "fuda-cards", "kazoku-ui", "hako-devices"]) {
      const entry = entries.find((work) => work.name === name);
      const row = collection.locator(".exhibit").filter({ has: page.getByRole("heading", { name: entry.title ?? name, exact: true }) });
      assert.equal(await row.getByRole("link", { name: "Demo", exact: true }).getAttribute("href"), entry.demo);
    }
    await page.close();
    console.log(`${width} × ${height}: entrance drawing, crest captions, and catalogue checked`);
  }
} finally {
  await browser?.close();
  server.close();
}
