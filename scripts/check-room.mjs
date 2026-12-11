import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../concepts/2/scripts/serve.mjs";

const port = Number(process.argv[2]);
if (![8480, 8481, 8482, 8483, 8484, 8485].includes(port)) throw new Error("Name a port from 8480 to 8485");
if (!process.env.BROWSER_MODULE) throw new Error("Set BROWSER_MODULE to the local browser test module");
const listener = spawnSync("lsof", [`-iTCP:${port}`, "-sTCP:LISTEN"]);
if (listener.status !== 1) throw new Error(`Could not confirm port ${port} is free`);
const { chromium } = await import(pathToFileURL(process.env.BROWSER_MODULE));
const publicDir = fileURLToPath(new URL(process.argv[3] ?? "../public", import.meta.url));
const server = await serve(publicDir, port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

const rects = (page) => page.evaluate(() => {
  const box = (node) => { const r = node.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  return {
    vp: [innerWidth, innerHeight],
    corner: box(document.getElementById("corner")),
    bar: [...document.querySelectorAll(".bar > *")].filter((n) => n.offsetWidth).map(box),
    labels: [...document.querySelectorAll(".label.near")].map(box),
    work: [...document.querySelectorAll(".work.is-faced")].map(box),
    name: document.getElementById("name").textContent,
  };
});
const centred = ([l, t, r, b], [w, h]) => l >= 0 && r <= w && t >= 0 && b <= h && Math.abs((l + r) / 2 - w / 2) < w * 0.2 && Math.abs((t + b) / 2 - h / 2) < h * 0.2;
const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];

try {
  // software drawing only, never the GPU
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const sizes = [["desktop", { viewport: { width: 1440, height: 900 } }], ["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [size, options] of sizes) {
    const page = await browser.newPage({ ...options, reducedMotion: "reduce" });
    // every label of the rooms that hold the longest names, in four languages, at its widest: nothing runs out of the label's box
    for (const lang of ["en", "ja", "de", "ko"]) {
      for (const path of ["gallery/hanabishi/itowa-ni-mitsumori-kikko-ni-hanabishi", "gallery/karahana", "gallery/yama-no-ji", "tower/10", "samurai/1", "golden/1"]) {
        await page.goto(`${origin}/${path}?lang=${lang}`);
        await page.locator(".label").first().waitFor({ state: "attached" });
        const wide = await page.evaluate(() => [...document.querySelectorAll(".label")].map((n) => { n.classList.add("near"); return [n.scrollWidth - n.clientWidth, n.textContent.slice(0, 12)]; }).filter(([over]) => over > 0));
        assert.deepEqual(wide, [], `${size} ${lang} ${path}: a label is wider than its box`);
      }
    }
    await page.goto(`${origin}/gallery/takanoha/sanmai-chigai-takanoha?lang=en`);
    await page.locator(".work.is-faced").waitFor();
    const first = await rects(page);
    assert(first.work.length === 1, `${size}: a work is faced`);
    for (const stop of [first.work[0], ...first.labels]) assert(apart(first.corner, stop), `${size}: the view buttons cover the frame or its label`);
    for (const bar of first.bar) assert(apart(first.corner, bar), `${size}: the view buttons touch the header`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${size}: no sideways scroll`);

    // the arrows walk frame, label, next frame; the bar keeps naming the crest
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector(".label.near") && !document.querySelector(".work.is-faced.near"));
    const label = await rects(page);
    assert.equal(label.name, first.name, `${size}: the bar names the crest at its label`);
    const [l, , r] = label.labels[0];
    assert(centred(label.labels[0], label.vp), `${size}: the label is on screen, in the middle`);
    assert(r - l > label.vp[0] * (size === "phone" ? 0.4 : 0.25), `${size}: the label is large enough to read`);
    assert(apart(label.corner, label.labels[0]), `${size}: the view buttons cover the label`);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction((was) => document.getElementById("name").textContent !== was, first.name);
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction((was) => document.getElementById("name").textContent === was, first.name);
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(() => document.querySelector(".work.is-faced"));

    // from the middle of the room, a click on a label (on a phone, the button for it) goes to that label, and again back to its frame
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(() => !document.querySelector(".label.near"));
    const spot = await page.evaluate(() => {
      const r = document.querySelectorAll(".label")[document.querySelector(".work.is-faced").dataset.index].getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    if (spot[0] > 0 && spot[0] < options.viewport.width) await page.mouse.click(...spot);
    else await page.locator("#read-label").click();
    await page.waitForFunction(() => document.querySelector(".label.near") && !document.querySelector(".work.is-faced.near"));
    const clicked = await rects(page);
    assert.equal(clicked.name, first.name, `${size}: a click on a label stays with its crest`);
    assert(centred(clicked.labels[0], clicked.vp), `${size}: a click on a label brings it to the middle`);
    await page.locator("#read-label").click();
    await page.waitForFunction(() => document.querySelector(".work.is-faced") && !document.querySelector(".label.near") === false);
    assert(centred((await rects(page)).work[0], clicked.vp), `${size}: the button goes back to the frame`);
    await page.close();
  }
  console.log("Room checks passed");
} finally {
  await browser?.close();
  server.close();
}
