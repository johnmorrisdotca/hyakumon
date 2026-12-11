import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";

const port = Number(process.argv[2]);
if (![8491, 8492].includes(port)) throw new Error("Name port 8491 or 8492");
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
    const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", timezoneId: "UTC" });
    await page.clock.install({ time: new Date("2025-01-01T23:59:55Z") });
    await page.clock.pauseAt(new Date("2025-01-01T23:59:58Z"));
    await page.goto(`${origin}/?lang=en`);
    await page.locator("html:not(.pending)").waitFor();
    const entrance = page.locator("#splash");
    const enter = entrance.getByRole("button", { name: "Enter the gallery" });
    const poster = await entrance.innerText();
    for (const phrase of ["The crest gallery", "Seeing is believing.", "A hundred crests, each drawn before your eyes with compass and ruler."]) {
      assert(poster.toLowerCase().includes(phrase.toLowerCase()), `${width} × ${height}: ${phrase}`);
    }
    assert(await entrance.locator(".sun").isVisible());
    assert(await enter.isVisible());
    assert.equal(await entrance.locator('.today, a[href^="/today"]').count(), 0);
    assert(await entrance.locator(".poster").evaluate((node) => node.scrollWidth <= node.clientWidth));
    console.log(`${width} × ${height} entrance: gallery label, lead, line, sun and gallery entry`);

    await enter.click();
    await page.clock.runFor(20);
    await page.locator("#open-finder").click();
    const today = page.locator('#finder a[href="/today?lang=en"]');
    assert.equal(await today.count(), 1);
    await today.click();
    await page.waitForURL(`${origin}/today?lang=en`);
    const calendar = page.locator(".today-calendar");
    const exhibit = page.locator(".today-exhibit");
    const crest = exhibit.getByRole("link");
    const time = calendar.locator("time");
    await calendar.locator("svg").waitFor();
    await crest.locator("svg").waitFor();
    assert.equal(await page.title(), "Today");
    const a = await calendar.boundingBox();
    const b = await exhibit.boundingBox();
    if (phone) assert(a.y + a.height <= b.y && a.x === b.x, "The calendar stacks above the crest");
    else assert(a.x + a.width <= b.x && a.y === b.y, "The calendar sits to the left of the crest");
    assert(await page.locator("html").evaluate((node) => node.scrollWidth <= node.clientWidth));
    assert.equal(await time.getAttribute("datetime"), "2025-01-01");
    const first = await crest.getAttribute("href");
    await page.clock.runFor(4000);
    assert.equal(await time.getAttribute("datetime"), "2025-01-02");
    const next = await crest.getAttribute("href");
    assert.notEqual(first, next);
    assert.match(next, /^\/mon\/\d+\/[\w-]+\?lang=en$/);
    await crest.click();
    await page.waitForURL(origin + next);
    await page.locator(".crest-poster").waitFor();
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
