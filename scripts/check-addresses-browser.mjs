import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";
import { empty } from "../concepts/2/data/book-families.js";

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
    const heading = page.locator(".crest-poster .p-title ruby");
    assert.equal(await heading.evaluate((node) => node.firstChild.textContent), "裏山吹");
    assert.equal(await heading.locator("rt").textContent(), "うらやまぶき");
    await page.locator(".p-share").click();
    assert.equal(await page.evaluate(() => window.sharedUrl), `https://hyakumon.com${canonical}`);
  }
  await page.goto(`${origin}${canonical}?lang=ja`);
  assert.equal(await page.locator(".crest-poster .p-title rt").textContent(), "うらやまぶき");
  const firstSearch = `${origin}/search?q=${encodeURIComponent("裏山吹")}&lang=en`;
  const secondSearch = `${origin}/search?q=paulownia+crest&lang=en`;
  const thirdSearch = `${origin}/search?q=yabuki&lang=en`;
  const response = await page.goto(firstSearch);
  assert((await response.text()).includes('<link rel="canonical" href="https://hyakumon.com/search" />'));
  const field = page.getByRole("searchbox", { name: "Search crests" });
  const kerria = page.locator('#finder .crests [data-go$="/ura-yamabuki"]');
  await kerria.waitFor();
  assert.equal(await kerria.locator(".row-ja rt").textContent(), "うらやまぶき");
  assert.equal(await field.inputValue(), "裏山吹");
  const historyLength = await page.evaluate(() => history.length);
  await field.fill("paulownia crest");
  await page.waitForURL(secondSearch);
  assert.equal(await page.evaluate(() => history.length), historyLength);
  await field.press("Enter");
  assert.equal(await page.evaluate(() => history.length), historyLength + 1);
  await field.fill("yabuki");
  await page.waitForURL(thirdSearch);
  await page.getByRole("button", { name: "Search crests", exact: true }).click();
  await page.goBack();
  await page.waitForURL(secondSearch);
  assert.equal(await field.inputValue(), "paulownia crest");
  await page.goBack();
  await page.waitForURL(firstSearch);
  await kerria.waitFor();
  assert.equal(await field.inputValue(), "裏山吹");
  await page.goForward();
  await page.waitForURL(secondSearch);
  await page.goBack();
  await kerria.click();
  await page.waitForURL(`${origin}/gallery/yamabuki/ura-yamabuki?lang=en`);
  await page.goBack();
  await page.waitForURL(firstSearch);
  await kerria.waitFor();

  await page.goto(`${origin}/building?lang=en`);
  const count = page.locator("#building-empty-count");
  await count.waitFor();
  assert.equal(await count.textContent(), "Families with no crest yet");
  assert.equal(await count.locator("+ dd").textContent(), String(empty.length));
  const labels = page.locator(".building-empty-families li");
  assert.equal(await labels.count(), empty.length);
  for (const [i, record] of empty.entries()) {
    const label = labels.nth(i);
    const side = record.page === "L" ? "left" : "right";
    assert(await label.isVisible(), record.family);
    assert.equal(await label.locator("[lang=ja]").textContent(), record.family);
    assert.equal(await label.locator(".building-coming").textContent(), "Coming");
    assert.equal(await label.locator("small").textContent(),
      `1892 book · frame ${record.frame}, ${side} page, row ${record.row}, column ${record.col} from the right`);
  }
} finally {
  await browser?.close();
  server.close();
}
