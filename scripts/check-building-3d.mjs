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
const server = await serve(fileURLToPath(new URL("../public", import.meta.url)), port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

const shot = (name) => fileURLToPath(new URL(`../concepts/shots/building-3d-${name}.png`, import.meta.url));
const selected = (page) => page.locator(".building-floors [aria-pressed=true]");
const stage = (page) => page.locator(".building-stage canvas");
const capture = (page) => stage(page).screenshot();

async function distinct(page, png) {
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data: rgba } = context.getImageData(0, 0, image.width, image.height);
    const seen = new Set();
    for (let i = 0; i < rgba.length; i += 4) seen.add((rgba[i] >> 3) << 10 | (rgba[i + 1] >> 3) << 5 | rgba[i + 2] >> 3);
    return seen.size;
  }, png.toString("base64"));
}

async function pixels(page, png, colour) {
  return page.evaluate(async ({ data, colour }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data: rgba } = context.getImageData(0, 0, image.width, image.height);
    let matches = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      if (colour.every((value, j) => Math.abs(rgba[i + j] - value) <= 1)) matches++;
    }
    return matches;
  }, { data: png.toString("base64"), colour });
}

try {
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  await desktop.goto(`${origin}/building?lang=en`);
  await desktop.getByRole("link", { name: "3D model" }).click();
  await stage(desktop).waitFor();
  assert.equal(await selected(desktop).textContent(), "Whole building");
  assert.equal(await desktop.locator(".building-floors button").count(), 11);
  const renderer = await stage(desktop).evaluate((canvas) => {
    const gl = canvas.getContext("webgl");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  });
  assert.match(renderer, /SwiftShader/i);
  const whole = await capture(desktop);
  assert(await distinct(desktop, whole) > 40, "The glass building, site and roof draw in software");
  assert((await desktop.locator(".model-label").count()) > 3, "Room labels show on the model");
  await desktop.screenshot({ path: shot("desktop"), fullPage: true });

  const box = await stage(desktop).boundingBox();
  await desktop.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await desktop.mouse.down();
  await desktop.mouse.move(box.x + box.width / 2 + 95, box.y + box.height / 2 + 22, { steps: 5 });
  await desktop.mouse.up();
  const orbit = await capture(desktop);
  assert(!whole.equals(orbit), "Dragging orbits the model");
  await desktop.mouse.wheel(0, -120);
  assert(!orbit.equals(await capture(desktop)), "The wheel zooms the model");
  await desktop.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await desktop.getByRole("button", { name: /back to Fit/ }).click();
  const fitted = await capture(desktop);
  for (const [how, press, release] of [["middle button", () => desktop.mouse.down({ button: "middle" }), () => desktop.mouse.up({ button: "middle" })], ["Ctrl", async () => { await desktop.keyboard.down("Control"); await desktop.mouse.down(); }, async () => { await desktop.mouse.up(); await desktop.keyboard.up("Control"); }]]) {
    await desktop.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await press();
    await desktop.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 30, { steps: 5 });
    await release();
    assert(!fitted.equals(await capture(desktop)), `A ${how} drag pans the model`);
    await desktop.getByRole("button", { name: /back to Fit/ }).click();
    assert(fitted.equals(await capture(desktop)), "Fit puts the pan back");
  }
  for (const layer of ["Glass", "Roof"]) {
    await desktop.getByRole("button", { name: layer, exact: true }).click();
    assert(!fitted.equals(await capture(desktop)), `${layer} layer peels away`);
    assert(desktop.url().includes(`${layer.toLowerCase()}=0`), `${layer} layer is in the address`);
    await desktop.getByRole("button", { name: layer, exact: true }).click();
  }
  assert(fitted.equals(await capture(desktop)), "Layers return to the whole building");
  await stage(desktop).press("ArrowRight");
  assert(!fitted.equals(await capture(desktop)), "Arrow keys orbit the model");
  await desktop.getByRole("button", { name: "Floor 2", exact: true }).click();
  assert.equal(await selected(desktop).textContent(), "2F");
  assert(!fitted.equals(await capture(desktop)), "The floor cut draws");
  await desktop.screenshot({ path: shot("cut-desktop"), fullPage: true });
  await desktop.locator('.model-label[data-room]:not([data-room=""])').first().hover();
  await desktop.locator(".map-pop").waitFor({ state: "visible" });
  await desktop.keyboard.press("Escape");
  await desktop.locator(".map-pop").waitFor({ state: "hidden" });

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await phone.goto(`${origin}/building?floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=ja`);
  await phone.getByRole("link", { name: "立体模型" }).click();
  await stage(phone).waitFor();
  assert.equal(await selected(phone).textContent(), "2F");
  assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
  assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
  assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const marked = await capture(phone);
  assert(await distinct(phone, marked) > 40, "The floor cut draws on the phone");
  await phone.screenshot({ path: shot("phone"), fullPage: true });

  const client = await phone.context().newCDPSession(phone);
  const phoneBox = await stage(phone).boundingBox();
  const x = phoneBox.x + phoneBox.width / 2, y = phoneBox.y + phoneBox.height / 2;
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x - 25, y, id: 1 }, { x: x + 25, y, id: 2 }] });
  await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - 60, y, id: 1 }, { x: x + 60, y, id: 2 }] });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert(!marked.equals(await capture(phone)), "Pinching zooms the model");
  await phone.getByRole("link", { name: "平面図" }).click();
  await phone.locator(".map-here").waitFor();
  assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
  assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
  console.log("Software model, floor cuts, room links, pointer and keyboard controls verified. Desktop and phone views saved.");
} finally {
  await browser?.close();
  server.close();
}
