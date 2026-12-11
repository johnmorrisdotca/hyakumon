// Writes public/og/<id>.png for every crest: the 1200 x 630 picture a link's preview shows.
// Each is the site's own poster, in its clean "card" layout (/?card=<id>), photographed in a headless browser and shrunk to a palette PNG.
//   node concepts/2/scripts/make-og-images.mjs --port 8480 [--force] [--only id,id] [--jobs 4]
// A picture that already exists is skipped unless --force is given. Run scripts/release.py first so public/ is current.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { serve } from "./serve.mjs";
import { toPalettePng } from "./png-palette.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../../public");
const outDir = path.join(publicDir, "og");
const args = process.argv.slice(2);
const option = (name) => args[args.indexOf(name) + 1];
const force = args.includes("--force");
const jobs = Number(args.includes("--jobs") ? option("--jobs") : 4);
const port = Number(option("--port"));
if (!args.includes("--port") || !Number.isInteger(port) || port < 8480 || port > 8499) throw new Error("Name a port from 8480 to 8499 with --port");
const { default: cat } = await import("../catalogue.js");

const ids = Object.keys(cat.crests).sort((a, b) => cat.crests[a][4] - cat.crests[b][4]);
const wanted = args.includes("--only") ? option("--only").split(",") : ids;
for (const id of wanted) if (!cat.crests[id]) throw new Error(`no crest called ${id}`);
mkdirSync(outDir, { recursive: true });
for (const old of readdirSync(outDir)) if (old.endsWith(".png") && !cat.crests[old.slice(0, -4)]) rmSync(path.join(outDir, old));
const todo = wanted.filter((id) => force || !existsSync(path.join(outDir, `${id}.png`)));
console.log(`${ids.length} crests, ${todo.length} pictures to make${todo.length ? "" : " (all there; --force makes them again)"}`);
if (!todo.length) process.exit(0);

if (spawnSync("lsof", [`-iTCP:${port}`, "-sTCP:LISTEN"]).status !== 1) throw new Error(`Could not confirm port ${port} is free`);
const server = await serve(publicDir, port);
console.log(`http://localhost:${port}`);
let browser;
const failed = [];
let done = 0;
try {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: Math.min(jobs, todo.length) }, async () => {
      const page = await context.newPage();
      while (queue.length) {
        const id = queue.shift();
        let ok = false;
        for (let attempt = 0; attempt < 3 && !ok; attempt++) {
          try {
            await page.goto(`http://localhost:${port}/?card=${id}`);
            await page.waitForFunction(() => document.body.dataset.card === "ready" && document.querySelector(".crest-poster .sun svg"), null, { timeout: 30000 });
            await page.evaluate(() => document.fonts.ready);
            writeFileSync(path.join(outDir, `${id}.png`), toPalettePng(await page.screenshot({ type: "png" }), 64));
            ok = true;
          } catch (error) {
            if (attempt === 2) failed.push(`${id}: ${error.message.split("\n")[0]}`);
          }
        }
        if (++done % 50 === 0) console.log(`  ${done} / ${todo.length}`);
      }
      await page.close();
    }),
  );
} finally {
  await browser?.close();
  server.close();
}
const files = readdirSync(outDir).filter((f) => f.endsWith(".png"));
const bytes = files.reduce((n, f) => n + statSync(path.join(outDir, f)).size, 0);
console.log(`public/og: ${files.length} pictures, ${(bytes / 1e6).toFixed(1)} MB in all, ${Math.round(bytes / files.length / 1000)} KB each on average`);
if (failed.length) {
  console.error(`${failed.length} failed:\n  ${failed.join("\n  ")}`);
  process.exit(1);
}
