import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";

const port = Number(process.argv[2]);
if (![8939, 8940].includes(port)) throw new Error("Name port 8939 or 8940");
if (!process.env.BROWSER_MODULE) throw new Error("Set BROWSER_MODULE to the local browser test module");
if (spawnSync("lsof", [`-iTCP:${port}`, "-sTCP:LISTEN"]).status !== 1) throw new Error(`Could not confirm port ${port} is free`);
const { chromium } = await import(pathToFileURL(process.env.BROWSER_MODULE));
const server = await serve(fileURLToPath(new URL("../public", import.meta.url)), port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

try {
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const canonical = "/mon/885/ura-yamabuki";
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: ({ url }) => (window.sharedUrl = url) });
  });
  for (const path of [canonical, "/mon/885", "/mon/ura-yamabuki"]) {
    await page.goto(`${origin}${path}?lang=en`);
    await page.locator(".crest-poster").waitFor();
    await page.waitForURL(`${origin}${canonical}?lang=en`);
    assert.equal(await page.locator(".crest-poster .p-number > b").textContent(), "885");
    assert.equal(await page.locator(".crest-poster .p-title [lang=ja]").textContent(), "裏山吹");
    await page.locator(".p-share").click();
    assert.equal(await page.evaluate(() => window.sharedUrl), `https://hyakumon.com${canonical}`);
  }
} finally {
  await browser?.close();
  server.close();
}
