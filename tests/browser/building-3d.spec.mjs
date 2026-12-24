import assert from "node:assert/strict";
import building from "../../src/concepts/2/building.ts";
import { expect, test } from "./fixtures.mjs";

const selected = (page) => page.locator(".building-floors [aria-pressed=true]");
const stage = (page) => page.locator(".building-stage canvas");
// The model alone, without the buttons that lie over its corner.
const capture = (page) => stage(page).screenshot({ style: "kazoku-choice-buttons { visibility: hidden }" });
const mode = (page, name) => page.getByRole("radio", { name, exact: true });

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

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("a drag moves the near side of the model the way the pointer goes", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=4&lang=en`);
    const near = page.locator(".model-label", { hasText: "041 Pine" });
    await near.waitFor();
    const canvas = stage(page);
    await canvas.scrollIntoViewIfNeeded();
    const start = await near.boundingBox();
    const box = await canvas.boundingBox();
    for (const [dx, dy] of [[90, 0], [0, 90]]) {
      await page.mouse.move(box.x + 40, box.y + 80);
      await page.mouse.down();
      await page.mouse.move(box.x + 40 + dx, box.y + 80 + dy, { steps: 4 });
      await page.mouse.up();
      await expect.poll(async () => {
        const now = await near.boundingBox();
        return dx ? now.x - start.x : now.y - start.y;
      }).toBeGreaterThan(5);
      await page.locator("kazoku-view-controls").evaluate((bar) => bar.set({ yaw: 0, tilt: 0 }));
      await expect.poll(async () => Math.round((await near.boundingBox()).y)).toBe(Math.round(start.y));
    }
  });

  test("a drag selects no text on the stage", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=4&lang=en`);
    await page.locator(".model-label").first().waitFor();
    await page.locator(".building-stage").scrollIntoViewIfNeeded();
    const label = await page.locator(".model-label:not([hidden])").first().boundingBox();
    await page.mouse.move(label.x + label.width / 2, label.y + label.height / 2);
    await page.mouse.down();
    await page.mouse.move(label.x + 300, label.y - 150, { steps: 4 });
    await page.mouse.up();
    assert.equal(await page.evaluate(() => getSelection().toString()), "");
  });

  test("a drag that starts on a label turns the model, and a click on one still picks its room", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=4&lang=en`);
    const label = page.locator(".model-label", { hasText: "041 Pine" });
    await label.waitFor();
    await stage(page).scrollIntoViewIfNeeded();
    const start = await label.boundingBox();
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(start.x + start.width / 2 + 120, start.y + start.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await label.boundingBox()).x - start.x).toBeGreaterThan(5);
    assert.doesNotMatch(page.url(), /room=/);
    await label.click();
    await page.waitForURL(/room=/);
  });

  test("the model says it is loading until it can draw", async ({ page, baseURL: origin }) => {
    let arrive;
    const held = new Promise((done) => { arrive = done; });
    await page.route("**/building-model.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(`${origin}/building?lang=en`);
    await mode(page, "3D").click();
    await page.getByText("Loading the 3D model…").waitFor();
    arrive();
    await stage(page).waitFor();
    await page.getByText("Loading the 3D model…").waitFor({ state: "hidden" });
  });

  test("the model can be moved to every part of the site and the wheel scrolls the page", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=10&roof=0&lang=en`);
    await page.locator(".model-label").first().waitFor();
    const canvas = stage(page);
    await canvas.scrollIntoViewIfNeeded();
    const controls = page.locator("kazoku-view-controls");
    const state = () => controls.evaluate((bar) => bar.state);
    const before = await page.evaluate(() => scrollY);
    await canvas.hover();
    await page.mouse.wheel(0, 200);
    await page.waitForFunction((y) => scrollY > y, before);
    assert.equal((await state()).zoom, 1, "A plain wheel does not zoom");
    await page.getByRole("button", { name: "Move the view", exact: true }).click();
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + 30, box.y + 70);
    await page.mouse.down();
    await page.mouse.move(box.x + 30 + box.width * 0.9, box.y + 70 + box.height * 0.8, { steps: 4 });
    await page.mouse.up();
    const moved = await state();
    assert(moved.panX > box.width * 0.85 && moved.panY > box.height * 0.75, "A plain drag moves the view past half its size");
    assert.equal(moved.yaw, 0, "Moving does not turn");
    for (let i = 0; i < 4; i++) {
      await page.mouse.move(box.x + 30, box.y + 70);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 10, box.y + box.height - 10, { steps: 2 });
      await page.mouse.up();
    }
    assert(await distinct(page, await capture(page)) > 10, "The view cannot be lost");
  });

  test("a floor's first view holds the whole floor", async ({ page, baseURL: origin }) => {
    for (const floor of [1, 2, 4, 10]) {
      await page.goto(`${origin}/building?view=3d&floor=${floor}&roof=0&lang=en`);
      await page.locator(".model-label").first().waitFor();
      const png = await capture(page);
      const cut = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
        context.drawImage(image, 0, 0);
        const { data: rgba } = context.getImageData(0, 0, image.width, image.height);
        let red = 0;
        for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
          const i = (y * image.width + x) * 4;
          if ((x < 3 || y < 3 || x >= image.width - 3 || y >= image.height - 3) && rgba[i] > 150 && rgba[i + 1] < 90 && rgba[i + 2] < 80) red++;
        }
        return red;
      }, png.toString("base64"));
      assert.equal(cut, 0, `Floor ${floor}'s outline stays inside the stage`);
    }
  });

  test("a label behind the building is not drawn", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&lang=en`);
    const cafe = page.locator(".model-label:not([hidden])", { hasText: "Mon Café" });
    await page.locator(".model-label", { hasText: "Tower of Complexity" }).waitFor();
    assert.equal(await cafe.count(), 0, "The café is under the upper floors");
    await page.getByRole("button", { name: "1F · Floor 1", exact: true }).click();
    // The café is under a roof of its own on 1F: the roof comes off to look in.
    await page.getByRole("button", { name: "Roof", exact: true }).click();
    await cafe.waitFor();
  });

  test("floors above the chosen one are all drawn, and plainly", async ({ page, baseURL: origin }) => {
    // Pixels of the stage that are clearly not what they were without the floors above.
    const changed = async (before, after) => page.evaluate(async (pngs) => {
      const [a, b] = await Promise.all(pngs.map(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      }));
      let count = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) count++;
      return count;
    }, [before.toString("base64"), after.toString("base64")]);
    for (const [floor, peel, expected] of [[8, "", "9 10"], [8, "&glass=0&roof=0", "9 10"], [2, "", "3 4 5 6 7 8 9 10"]]) {
      const shots = [];
      for (const above of ["", "&above=1"]) {
        await page.goto(`${origin}/building?view=3d&floor=${floor}&lang=en${peel}${above}`);
        await page.locator(".model-label").first().waitFor();
        assert.equal(await stage(page).getAttribute("data-above"), above ? expected : "");
        shots.push(await capture(page));
      }
      const count = await changed(...shots);
      assert(count > 4000, `Floor ${floor}${peel}: ${count} pixels show the floors above`);
    }
  });

  test("a change of floor eases across, and is instant when motion is reduced", async ({ page, baseURL: origin }) => {
    const choose = (floor) => page.evaluate(async (n) => {
      const canvas = document.querySelector(".building-stage canvas");
      const started = performance.now();
      document.querySelector(`.building-floors [data-floor="${n}"]`).click();
      await new Promise((done) => requestAnimationFrame(done));
      const first = { moving: canvas.dataset.moving === "true", cut: Number(canvas.dataset.cut) };
      while (canvas.dataset.moving) await new Promise((done) => requestAnimationFrame(done));
      return { first, took: performance.now() - started, cut: Number(canvas.dataset.cut) };
    }, floor);
    await page.goto(`${origin}/building?view=3d&floor=2&lang=en`);
    await page.locator(".model-label").first().waitFor();
    const instant = await choose(4);
    assert.deepEqual(instant.first, { moving: false, cut: 4 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const eased = await choose(9);
    assert(eased.first.moving && eased.first.cut < 9, "Not there on the next frame");
    assert.equal(eased.cut, 9);
    assert(eased.took > 800 && eased.took < 2000, `Arrived in ${eased.took} ms`);
  });

  test("the model turns when played, about each axis, and goes on turning across a floor change", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=5&above=1&lang=en`);
    await page.locator(".model-label").first().waitFor();
    const bar = page.locator("kazoku-view-controls");
    const press = (name) => bar.locator(`[data-b="${name}"]`).click();
    await bar.locator('[data-b="more"]').click();
    for (const [axis, key] of [["angle", "yaw"], ["tilt", "tilt"], ["roll", "roll"]]) {
      const still = await capture(page);
      await press(`axis-${axis}`);
      await expect.poll(() => bar.evaluate((node, name) => Math.abs(node.state[name]), key)).toBeGreaterThan(8);
      await press("play");
      assert(!still.equals(await capture(page)), `Choosing ${axis} turns the model about it`);
      await press("front");
      await bar.locator("#yaw").fill("25");
      assert.equal(await bar.evaluate((node, name) => Math.round(node.state[name]), key), 25);
      assert(!still.equals(await capture(page)), `The slider turns the model's ${axis}`);
      await press("front");
    }
    await press("play");
    await page.getByRole("button", { name: "7F · Floor 7", exact: true }).click();
    assert.deepEqual(await bar.evaluate((node) => [node.state.turning, node.getAttribute("axis")]), [true, "roll"]);
    const then = await capture(page);
    await expect.poll(async () => then.equals(await capture(page))).toBe(false);
  });

  test("an address the page writes opens in the state it was written from", async ({ page, baseURL: origin }) => {
    const state = async () => {
      await page.locator(".building-floors [aria-pressed=true]").waitFor();
      return page.evaluate(() => ({
        view: document.querySelector("kazoku-choice-buttons").value,
        floor: document.querySelector(".building-floors [aria-pressed=true]").dataset.floor,
        room: document.querySelector("#map-room")?.value ?? null,
        note: document.querySelector(".building-room-info")?.textContent.replace(/\s+/g, " ").trim() ?? null,
        off: [...document.querySelectorAll("[data-layer][aria-pressed=false]")].map((button) => button.dataset.layer),
      }));
    };
    const reopens = async (room) => {
      const written = await state();
      assert.equal(written.room ?? "", room);
      await page.goto(page.url());
      // A roofed room has no label to wait for: the canvas says when it has drawn.
      if (written.view === "3d") await page.locator(".building-stage canvas[data-cut]").waitFor();
      assert.deepEqual(await state(), written, page.url());
    };
    const floor = (n) => page.locator(`.building-floors [data-floor="${n}"]`).click();
    await page.goto(`${origin}/building?view=3d&lang=en`);
    await page.locator(".model-label").first().waitFor();
    // A gallery, a ground, and the rooms whose id is the same floor after floor.
    for (const [n, room] of [[4, "gallery/matsu/1"], [1, "garden-0"], [5, "accessible"], [3, "toilets"], [7, "tower/lift"], [2, "plants/stair-1"]]) {
      await floor(n);
      await page.locator("#map-room").selectOption(room);
      assert((await state()).note.startsWith("You are here"));
      await reopens(room);
    }
    await page.locator('[data-layer="glass"]').click();
    await page.locator('[data-layer="above"]').click();
    await reopens("plants/stair-1");
    await floor(0);
    await reopens("");
    // The floor plan, arrived at from a room and then moved to another floor.
    await page.goto(`${origin}/building?floor=5&room=accessible&lang=en`);
    assert.equal((await state()).room, "accessible");
    await floor(3);
    assert.doesNotMatch(page.url(), /room=/);
    await floor(5);
    await reopens("accessible");
    await floor(3);
    await reopens("");
  });

  test("the roof over the chosen floor is drawn, and hides the rooms under it", async ({ page, baseURL: origin }) => {
    const shown = () => page.locator(".model-label:not([hidden])").allTextContents();
    // The colour of the model just under where a room's label sits.
    const colour = async (at) => page.evaluate(async ({ data, x, y }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
      context.drawImage(image, 0, 0);
      return [...context.getImageData(x, y, 1, 1).data].slice(0, 3).join(" ");
    }, { data: (await capture(page)).toString("base64"), ...at });
    // A wing's top floor keeps the rooms of the tower, which goes on above it.
    const top = Math.max(...building.floors.filter(({ rooms }) => rooms.some(({ kind }) => kind === "gallery")).map(({ level }) => level));
    for (const [floor, name, open] of [[10, "10F", null], [top, /^\d{3}/, `${top}F`]]) {
      await page.goto(`${origin}/building?view=3d&floor=${floor}&roof=0&lang=en`);
      const label = page.locator(".model-label:not([hidden])", { hasText: name }).first();
      await label.waitFor();
      const room = await label.textContent();
      const [box, frame] = [await label.boundingBox(), await stage(page).boundingBox()];
      const at = { x: Math.round(box.x - frame.x + box.width / 2), y: Math.round(box.y - frame.y + box.height + 5) };
      const bare = await colour(at);
      await page.locator('[data-layer="roof"]').click();
      await expect.poll(shown).not.toContain(room);
      assert.notEqual(await colour(at), bare, `Floor ${floor} is roofed`);
      if (open) assert((await shown()).includes(open), "Rooms with a floor above them keep their labels");
      await page.locator('[data-layer="roof"]').click();
      await expect.poll(shown).toContain(room);
    }
  });

  test("a band of the elevation goes to its floor", async ({ page, baseURL: origin }) => {
    const band = (n) => page.getByRole("button", { name: `Floor ${n} · ${n}F`, exact: true });
    await page.goto(`${origin}/building?view=3d&lang=en`);
    await band(4).click();
    assert.match(page.url(), /floor=4/);
    assert.equal(await selected(page).textContent(), "4F");
    assert.equal(await band(4).getAttribute("aria-current"), "true");
    await band(9).focus();
    await page.keyboard.press("Enter");
    assert.match(page.url(), /floor=9/);
    assert(await band(9).evaluate((node) => node === document.activeElement), "The focus stays on the band");
    // The whole width of the card belongs to a floor, past the end of its drawing.
    const box = await band(2).boundingBox();
    await page.mouse.click(box.x + 3, box.y + box.height / 2);
    assert.match(page.url(), /floor=2/);
    await page.goto(`${origin}/building?lang=en`);
    await band(3).click();
    assert.match(page.url(), /floor=3/);
    await page.getByRole("heading", { name: "Floor 3", exact: true }).waitFor();
  });

  test("the floor slider changes the floor and follows it", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=4&lang=en`);
    const slider = page.getByRole("slider", { name: "Choose a floor" });
    await slider.focus();
    for (const [key, floor] of [["ArrowRight", 5], ["ArrowLeft", 4], ["End", 10], ["Home", 1]]) {
      await page.keyboard.press(key);
      await expect.poll(() => selected(page).textContent()).toBe(`${floor}F`);
      assert.match(page.url(), new RegExp(`floor=${floor}(&|$)`));
    }
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    const at = (floor) => box.x + 14 + ((box.width - 28) * (floor - 1)) / 9;
    await page.mouse.move(at(1), box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(at(7), box.y + box.height / 2, { steps: 8 });
    assert.equal(await selected(page).textContent(), "1F", "The floor waits for the thumb to come to rest");
    await page.mouse.up();
    await expect.poll(() => selected(page).textContent()).toBe("7F");
    await page.getByRole("button", { name: "2F · Floor 2", exact: true }).click();
    assert.equal(await slider.inputValue(), "2");
    await page.locator('.building-floors [data-floor="0"]').click();
    await slider.focus();
    await page.keyboard.press("End");
    await expect.poll(() => selected(page).textContent()).toBe("10F");
  });

  test("a chosen room is never left under a roof", async ({ page, baseURL: origin }) => {
    const roof = page.locator('[data-layer="roof"]');
    await page.goto(`${origin}/building?view=3d&floor=10&lang=en`);
    await page.locator(".building-stage canvas[data-cut]").waitFor();
    assert.equal(await roof.getAttribute("aria-pressed"), "true");
    await page.locator("#map-room").selectOption("tower/lift");
    assert.equal(await roof.getAttribute("aria-pressed"), "false");
    assert.match(page.url(), /roof=0/);
    await page.locator(".model-label:not([hidden])", { hasText: "Lift" }).waitFor();
    await page.goto(`${origin}/building?view=3d&floor=10&room=tower%2Flift&lang=en`);
    await page.locator(".model-label:not([hidden])", { hasText: "Lift" }).waitFor();
    assert.match(page.url(), /roof=0/);
    // A room with a floor above it leaves the roof on.
    await page.goto(`${origin}/building?view=3d&floor=7&room=tower%2Flift&lang=en`);
    assert.equal(await roof.getAttribute("aria-pressed"), "true");
  });

  test("nothing under a solid roof can be pointed at", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=10&roof=0&lang=en`);
    const label = page.locator(".model-label", { hasText: "10F" });
    await label.waitFor();
    await stage(page).scrollIntoViewIfNeeded();
    const box = await label.boundingBox();
    const spot = [box.x + box.width / 2, box.y + box.height + 6];
    const away = await stage(page).boundingBox();
    const point = async () => {
      await page.mouse.move(away.x + 5, away.y + 5);
      await page.mouse.move(...spot);
    };
    await point();
    await page.locator(".map-pop").waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await page.locator('[data-layer="roof"]').click();
    await expect.poll(() => page.locator(".model-label:not([hidden])").count()).toBe(0);
    await stage(page).scrollIntoViewIfNeeded();
    await point();
    await page.waitForTimeout(400);
    assert(await page.locator(".map-pop").isHidden(), "No card for a room under the roof");
  });

  test("the software model responds to floor, layer, camera and keyboard controls", async ({ page: desktop, baseURL: origin }, testInfo) => {
    await desktop.goto(`${origin}/building?lang=en`);
    await mode(desktop, "3D").click();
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
    await desktop.screenshot({ path: testInfo.outputPath("desktop.png"), fullPage: true });

    const box = await stage(desktop).boundingBox();
    await desktop.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await desktop.mouse.down();
    await desktop.mouse.move(box.x + box.width / 2 + 95, box.y + box.height / 2 + 22, { steps: 5 });
    await desktop.mouse.up();
    const orbit = await capture(desktop);
    assert(!whole.equals(orbit), "Dragging orbits the model");
    await desktop.keyboard.down("Control");
    await desktop.mouse.wheel(0, -40);
    await desktop.keyboard.up("Control");
    assert(!orbit.equals(await capture(desktop)), "Ctrl and the wheel zoom the model");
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
    await desktop.getByRole("button", { name: "2F · Floor 2", exact: true }).click();
    assert.equal(await selected(desktop).textContent(), "2F");
    assert(!fitted.equals(await capture(desktop)), "The floor cut draws");
    await desktop.screenshot({ path: testInfo.outputPath("cut-desktop.png"), fullPage: true });
    await desktop.locator('.model-label[data-room]:not([data-room=""])').first().hover();
    await desktop.locator(".map-pop").waitFor({ state: "visible" });
    await desktop.keyboard.press("Escape");
    await desktop.locator(".map-pop").waitFor({ state: "hidden" });
  });

  // What a reload would lose: a mark on the window.
  const marked = (page) => page.evaluate(() => { window.sameDocument = true; });
  const same = (page) => page.evaluate(() => window.sameDocument === true);
  const address = (page) => new URL(page.url()).pathname + new URL(page.url()).search;
  const focused = (page) => page.evaluate(() => document.activeElement?.shadowRoot?.activeElement?.textContent);
  const at = async (page) => [await page.evaluate(() => Math.round(scrollY)), await mode(page, "2D").boundingBox()];

  test("2D and 3D change in place, keeping the floor, the room, the search and the place on the page", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=en`);
    await page.locator(".building-plan").waitFor();
    await marked(page);
    await page.getByRole("searchbox").fill("pine");
    await page.locator("[data-hit]").first().waitFor();
    assert.equal(await page.getByRole("radiogroup", { name: "View" }).count(), 1);
    assert.equal(await page.locator(".building-views").count(), 0);
    await page.evaluate(() => scrollTo(0, 160));
    const flat = await at(page);
    await mode(page, "3D").click();
    await page.locator(".building-stage canvas[data-cut]").waitFor();
    await page.locator(".building-model-tools").waitFor();
    assert.equal(address(page), "/building?view=3d&floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=en");
    assert.deepEqual(await at(page), flat, "The page and the buttons stay where they were");
    assert.equal(await focused(page), "3D");
    const kept = async () => {
      assert.equal(await selected(page).textContent(), "2F");
      assert.equal(await page.locator("#map-room").inputValue(), "gallery/kiri/1");
      assert.equal(await page.getByRole("searchbox").inputValue(), "pine");
      assert((await page.locator("[data-hit]").count()) > 0);
      assert(await same(page), "No page load");
    };
    await kept();
    const bar = page.locator("kazoku-view-controls");
    await bar.evaluate((node) => node.set({ yaw: 40, zoom: 2 }));
    await mode(page, "2D").click();
    await page.locator(".building-plan").waitFor();
    assert.equal(address(page), "/building?floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=en");
    assert.deepEqual(await at(page), flat);
    assert.equal(await focused(page), "2D");
    assert.equal(await page.locator(".building-plan .map-hit.selected").getAttribute("data-map-room"), "gallery/kiri/1");
    assert.equal(await page.locator("kazoku-view-controls, .building-stage").count(), 0);
    await kept();
    await mode(page, "3D").click();
    assert.equal(await page.locator(".building-loading").isHidden(), true, "The model is there at once");
    assert.deepEqual(await bar.evaluate((node) => [Math.round(node.state.yaw), node.state.zoom]), [40, 2]);
    await kept();
  });

  test("the arrow keys move between 2D and 3D and the focus stays on the buttons", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?lang=en`);
    await mode(page, "2D").focus();
    for (const [key, name, view] of [["ArrowRight", "3D", true], ["ArrowLeft", "2D", false], ["End", "3D", true], ["Home", "2D", false]]) {
      await page.keyboard.press(key);
      await (view ? page.locator(".building-stage canvas[data-cut]") : page.locator(".building-plan")).waitFor();
      assert.equal(await mode(page, name).getAttribute("aria-checked"), "true");
      assert.equal(await focused(page), name);
      assert.equal(page.url().includes("view=3d"), view);
    }
  });

  test("the chosen one of 2D and 3D is filled like the chosen floor", async ({ page, baseURL: origin }) => {
    const fill = (target) => target.evaluate((button) => getComputedStyle(button).backgroundColor);
    await page.goto(`${origin}/building?lang=en`);
    const floor = await fill(page.locator(".building-floors [aria-pressed=true]"));
    for (const [on, off] of [["2D", "3D"], ["3D", "2D"], ["2D", "3D"]]) {
      if ((await mode(page, on).getAttribute("aria-checked")) !== "true") await mode(page, on).click();
      await expect.poll(() => fill(mode(page, on))).toBe(floor);
      await expect.poll(() => fill(mode(page, off))).not.toBe(floor);
    }
    await page.locator('.building-floors [data-floor="4"]').click();
    await expect.poll(() => fill(mode(page, "2D"))).toBe(floor);
  });

  test("an old 3D link opens in 3D, and the whole building comes back after 1F on the plan", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&lang=en`);
    await page.locator(".building-stage canvas[data-cut]").waitFor();
    assert.equal(await mode(page, "3D").getAttribute("aria-checked"), "true");
    assert.equal(await selected(page).textContent(), "Whole building");
    await mode(page, "2D").click();
    assert.equal(await selected(page).textContent(), "1F");
    assert.equal(address(page), "/building?lang=en");
    await mode(page, "3D").click();
    assert.equal(await selected(page).textContent(), "Whole building");
    assert.equal(address(page), "/building?view=3d&lang=en");
    // A floor chosen on the plan is the model's floor too, and the model is there without easing across.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await mode(page, "2D").click();
    await page.locator('.building-floors [data-floor="7"]').click();
    await mode(page, "3D").click();
    assert.equal(await selected(page).textContent(), "7F");
    assert.equal(await stage(page).getAttribute("data-moving"), null);
    await expect(stage(page)).toHaveAttribute("data-cut", "7");
  });

  test("a roof put back over the chosen room stays through a look at the plan", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?view=3d&floor=10&room=tower%2Flift&lang=en`);
    await page.locator(".building-stage canvas[data-cut]").waitFor();
    const roof = page.locator('[data-layer="roof"]');
    await roof.click();
    await mode(page, "2D").click();
    await mode(page, "3D").click();
    assert.equal(await roof.getAttribute("aria-pressed"), "true");
  });

  test("the model asks for no animation frames while the plan shows", async ({ page, baseURL: origin }) => {
    await page.addInitScript(() => {
      const ask = window.requestAnimationFrame.bind(window);
      window.asked = 0;
      window.requestAnimationFrame = (step) => {
        if (/building-model|view-controls/.test(new Error().stack)) window.asked++;
        return ask(step);
      };
    });
    await page.goto(`${origin}/building?view=3d&floor=2&lang=en`);
    await page.locator(".model-label").first().waitFor();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator('kazoku-view-controls [data-b="play"]').click();
    // A floor still easing across, with the model turning.
    await page.locator('.building-floors [data-floor="8"]').click();
    await mode(page, "2D").click();
    await page.waitForTimeout(200);
    const then = await page.evaluate(() => window.asked);
    assert(then > 0);
    await page.locator('.building-floors [data-floor="4"]').click();
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.asked), then);
    await mode(page, "3D").click();
    await expect.poll(() => page.evaluate(() => window.asked)).toBeGreaterThan(then + 5);
    assert.equal(await page.locator("kazoku-view-controls").evaluate((bar) => bar.state.turning), true, "The turn under way goes on");
  });

  test("without WebGL the model says so and 2D still works", async ({ page, baseURL: origin }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl" ? null : get.call(this, kind, ...rest);
      };
    });
    await page.goto(`${origin}/building?lang=en`);
    await mode(page, "3D").click();
    await page.getByText("The 3D model is unavailable.", { exact: false }).waitFor();
    const message = await page.locator(".building-no-model").boundingBox();
    const button = await mode(page, "2D").boundingBox();
    assert(button.y + button.height <= message.y, "The buttons do not cover the message");
    await mode(page, "2D").click();
    await page.locator(".building-plan").waitFor();
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the phone model supports pinch zoom and preserves the return link to a crest", async ({ page: phone, baseURL: origin }, testInfo) => {
    await phone.goto(`${origin}/building?floor=2&room=gallery%2Fkiri%2F1&crest=gosan-no-kiri&lang=ja`);
    await mode(phone, "3D").click();
    await stage(phone).waitFor();
    assert.equal(await selected(phone).textContent(), "2F");
    assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
    assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
    assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const marked = await capture(phone);
    assert(await distinct(phone, marked) > 40, "The floor cut draws on the phone");
    await phone.screenshot({ path: testInfo.outputPath("phone.png"), fullPage: true });

    const canvas = stage(phone);
    await canvas.scrollIntoViewIfNeeded();
    const { x, y } = await canvas.evaluate((node) => {
      const { left, top, width, height } = node.getBoundingClientRect();
      const x = Math.round(left + width / 2);
      // Start both fingers on the canvas, clear of the interactive room labels above it.
      for (const fraction of [0.25, 0.5, 0.75]) {
        const y = Math.round(top + height * fraction);
        if ([-25, 25].every((dx) => document.elementFromPoint(x + dx, y) === node)) return { x, y };
      }
      throw new Error("No unobstructed canvas area for a pinch");
    });
    const controls = phone.locator("kazoku-view-controls");
    const readZoom = () => controls.evaluate((element) => element.state.zoom);
    const zoom = await readZoom();
    const client = await phone.context().newCDPSession(phone);
    const points = (spread) => [{ x: x - spread, y, id: 1 }, { x: x + spread, y, id: 2 }];
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(25) });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(45) });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(60) });
    await expect.poll(readZoom).toBeGreaterThan(zoom);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => marked.equals(await capture(phone))).toBe(false);
    await mode(phone, "2D").click();
    await phone.locator(".map-here").waitFor();
    assert.equal(await phone.locator("#map-room").inputValue(), "gallery/kiri/1");
    assert.equal(await phone.locator(".building-open").getAttribute("href"), "/gallery/kiri/gosan-no-kiri?lang=ja");
  });

  test("the 2D and 3D buttons stay in the corner of the map, clear of what is drawn on it", async ({ page, baseURL: origin }) => {
    await page.goto(`${origin}/building?lang=ja`);
    await page.locator(".building-plan").waitFor();
    const group = page.getByRole("radiogroup", { name: "表示" });
    await group.waitFor();
    const corner = async (frame) => {
      const [map, buttons] = [await page.locator(frame).boundingBox(), await group.boundingBox()];
      return [buttons.x - map.x, buttons.y - map.y, buttons.width, buttons.height].map(Math.round);
    };
    for (const name of ["2D", "3D"]) assert((await mode(page, name).boundingBox()).height >= 44);
    const flat = await corner(".building-map");
    await page.locator(".building-plan-scroll").evaluate((node) => { node.scrollLeft = node.scrollWidth; });
    assert.deepEqual(await corner(".building-map"), flat, "They do not scroll with the plan");
    const clear = () => page.evaluate(() => {
      const a = document.querySelector("kazoku-choice-buttons").getBoundingClientRect();
      return [...document.querySelectorAll(".map-north, .map-scale, kazoku-view-controls")].every((node) => {
        const b = node.getBoundingClientRect();
        return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
      });
    });
    for (const left of [0, 10_000]) {
      await page.locator(".building-plan-scroll").evaluate((node, x) => { node.scrollLeft = x; }, left);
      assert(await clear());
    }
    await mode(page, "3D").tap();
    await page.locator(".building-stage canvas[data-cut]").waitFor();
    assert.deepEqual(await corner(".building-map"), flat);
    assert(await clear());
    assert.equal(await page.locator(".map-pop").isHidden(), true);
    assert.equal(await page.locator("kazoku-view-controls").evaluate((bar) => bar.state.yaw), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  });
});
