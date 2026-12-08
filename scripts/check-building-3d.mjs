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
const server = await serve(fileURLToPath(new URL("../public", import.meta.url)), port);
const origin = `http://localhost:${port}`;
console.log(origin);
let browser;

const shot = (name) => fileURLToPath(new URL(`../concepts/shots/building-3d-${name}.png`, import.meta.url));
const selected = (page) => page.locator(".building-floors [aria-pressed=true]");
const stage = (page) => page.locator(".building-stage canvas");
const capture = (page) => stage(page).screenshot();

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
  assert(await pixels(desktop, whole, [229, 223, 207]) > 1000, "The roof plates draw in software");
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
  await desktop.getByRole("button", { name: "Reset view" }).click();
  assert(whole.equals(await capture(desktop)));
  await stage(desktop).press("ArrowRight");
  assert(!whole.equals(await capture(desktop)), "Arrow keys orbit the model");
  await desktop.getByRole("button", { name: "Floor 2", exact: true }).click();
  assert.equal(await selected(desktop).textContent(), "2F");
  assert(!whole.equals(await capture(desktop)), "The floor cut draws");
  await desktop.screenshot({ path: shot("cut-desktop"), fullPage: true });

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await phone.goto(`${origin}/building?floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=ja`);
  await phone.getByRole("link", { name: "立体模型" }).click();
  await stage(phone).waitFor();
  assert.equal(await selected(phone).textContent(), "2F");
  assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
  assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
  assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const marked = await capture(phone);
  assert(await pixels(phone, marked, [191, 49, 39]) > 100, "The chosen room is filled with the accent colour");
  await phone.screenshot({ path: shot("phone"), fullPage: true });

  const client = await phone.context().newCDPSession(phone);
  const phoneBox = await stage(phone).boundingBox();
  const x = phoneBox.x + phoneBox.width / 2, y = phoneBox.y + phoneBox.height / 2;
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x - 25, y, id: 1 }, { x: x + 25, y, id: 2 }] });
  await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - 60, y, id: 1 }, { x: x + 60, y, id: 2 }] });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert(!marked.equals(await capture(phone)), "Pinching zooms the model");
  await phone.getByRole("link", { name: "平面図" }).click();
  await phone.locator('.map-here').waitFor();
  assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
  assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
  console.log("Software model, floor cuts, room links, pointer and keyboard controls verified. Desktop and phone views saved.");
} finally {
  await browser?.close();
  server.close();
}
