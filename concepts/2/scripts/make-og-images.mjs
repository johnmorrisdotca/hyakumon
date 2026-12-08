// Writes public/og/<id>.png for every crest: the 1200 x 630 picture a link's preview shows.
// Each is the site's own poster, in its clean "card" layout (/?card=<id>), photographed in a headless browser and shrunk to a palette PNG.
//   node concepts/2/scripts/make-og-images.mjs [--force] [--only id,id] [--jobs 4]
// A picture that already exists is skipped unless --force is given. Run scripts/release.py first so public/ is current.
// The browser comes from PLAYWRIGHT (the path of @playwright/test's index.mjs); the server takes the first free port from 8930 to 8949.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "./serve.mjs";
import { toPalettePng } from "./png-palette.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../../public");
const outDir = path.join(publicDir, "og");
const args = process.argv.slice(2);
const option = (name) => args[args.indexOf(name) + 1];
const force = args.includes("--force");
const jobs = Number(args.includes("--jobs") ? option("--jobs") : 4);
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT ?? path.join(homedir(), "Projects/kamon-crests/node_modules/@playwright/test/index.mjs")).href);
const { default: cat } = await import("../catalogue.js");

const ids = Object.keys(cat.crests).sort((a, b) => cat.crests[a][4] - cat.crests[b][4]);
const wanted = args.includes("--only") ? option("--only").split(",") : ids;
for (const id of wanted) if (!cat.crests[id]) throw new Error(`no crest called ${id}`);
mkdirSync(outDir, { recursive: true });
for (const old of readdirSync(outDir)) if (old.endsWith(".png") && !cat.crests[old.slice(0, -4)]) rmSync(path.join(outDir, old));
const todo = wanted.filter((id) => force || !existsSync(path.join(outDir, `${id}.png`)));
console.log(`${ids.length} crests, ${todo.length} pictures to make${todo.length ? "" : " (all there; --force makes them again)"}`);
if (!todo.length) process.exit(0);

let server = null, port = 8930;
for (; port <= 8949 && !server; port++) server = await serve(publicDir, port).catch(() => null);
if (!server) throw new Error("no free port from 8930 to 8949");
port--;
const browser = await chromium.launch();
const failed = [];
let done = 0;
try {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: Math.min(jobs, todo.length) }, async () => {
      const page = await context.newPage();
      for (let id; (id = queue.shift()); ) {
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
  await browser.close();
  server.close();
}
const files = readdirSync(outDir).filter((f) => f.endsWith(".png"));
const bytes = files.reduce((n, f) => n + statSync(path.join(outDir, f)).size, 0);
console.log(`public/og: ${files.length} pictures, ${(bytes / 1e6).toFixed(1)} MB in all, ${Math.round(bytes / files.length / 1000)} KB each on average`);
if (failed.length) {
  console.error(`${failed.length} failed:\n  ${failed.join("\n  ")}`);
  process.exit(1);
}
