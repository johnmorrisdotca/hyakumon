// Writes public/mon/<no>/<id>.html for every crest in the catalogue, and public/sitemap.xml.
// Each page is the entrance page (public/index.html, made by scripts/release.py) with its own title, description, preview picture and address.
//   node concepts/2/scripts/make-crest-pages.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../../public");
const fromScripts = createRequire(new URL("../../../scripts/package.json", import.meta.url));
const { ruby } = await import(fromScripts.resolve("@johnmorrisdotca/kazoku-ui/ruby"));
const { default: cat } = await import("../catalogue.js");
const { BAY_HOUSES, GOLDEN, HOUSES, TOWER } = await import("../halls.js");
const { museumPlan } = await import("../plan.js");
const { crestPath, ORIGIN } = await import("../names.js");
const { default: en } = await import("../i18n/en.js");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pad = (n, width = 3) => String(n).padStart(width, "0");

const family = {};
for (const [fIndex, f] of cat.families.entries()) {
  for (const [i, id] of f.crests.entries()) family[id] = { ...f, place: `${pad(fIndex + 1)}–${pad(i + 1, 2)}` };
}
const ids = Object.keys(cat.crests).sort((a, b) => cat.crests[a][4] - cat.crests[b][4]);

const template = readFileSync(path.join(publicDir, "index.html"), "utf8");
// everything the entrance says about itself is taken out, and each crest says its own
const bare = template
  .replace(/<title>[^<]*<\/title>\n?/, "")
  .replace(/<meta (?:property="og:[^"]*"|name="(?:description|twitter:[^"]*)")[^>]*>\n?/g, "")
  .replace(/<link rel="canonical"[^>]*>\n?/, "")
  .replace(/<base [^>]*>\n?/, "");
if (!bare.includes('<meta name="viewport"') || !bare.includes('<section id="splash"')) throw new Error("public/index.html is not the page this expects: run scripts/release.py first");

const mon = path.join(publicDir, "mon");
mkdirSync(mon, { recursive: true });
for (const old of readdirSync(mon, { withFileTypes: true })) {
  if (old.name.endsWith(".html") || (old.isDirectory() && /^\d+$/.test(old.name))) {
    rmSync(path.join(mon, old.name), { recursive: old.isDirectory() });
  }
}

for (const id of ids) {
  const [en, ja, reading, , no] = cat.crests[id];
  const f = family[id];
  const address = crestPath(id);
  const url = ORIGIN + address;
  const title = `${ja} ${en}｜百紋 Hyakumon`;
  const description =
    `${en} (${ja}, ${reading}): crest № ${pad(no)} in the ${f.en} family (${f.ja}). Watch it drawn with compass and ruler. ` +
    `${f.ja}の家紋「${ja}」（${reading}）。百紋のNo.${pad(no)}で、コンパスと定規で描かれる様子を見られます。`;
  const head = [
    `<title>${esc(title)}</title>`,
    `<base href="/">`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${ORIGIN}/og/${id}.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:type" content="website" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n");
  const page = bare
    .replace(/(<meta name="viewport"[^>]*>\n?)/, `$1${head}\n`)
    .replace('<section id="splash"', '<section id="splash" hidden')
    .replace('<section class="xposter" id="xposter" hidden></section>', () =>
      `<section class="xposter" id="xposter"><header class="crest-heading"><h1 lang="ja" style="--chars:${[...ja].length}">${ruby(ja, reading)}</h1><p>${esc(en)}</p></header></section>`);
  const file = path.join(publicDir, address + ".html");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, page);
}

const searchTitle = en["finder.searchLabel"];
const searchUrl = `${ORIGIN}/search`;
writeFileSync(path.join(publicDir, "search.html"), template
  .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(searchTitle)} · Hyakumon</title>`)
  .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${searchUrl}" />`)
  .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${searchUrl}" />`)
  .replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${esc(searchTitle)}" />`));

const todayUrl = `${ORIGIN}/today`;
const todayTemplate = readFileSync(path.join(here, "../today-page.html"), "utf8");
writeFileSync(path.join(publicDir, "today-page.html"), todayTemplate
  .replace(/(data-t="([\w.]+)"[^>]*>)(?=<\/)/g, (_, tag, key) => tag + esc(en[key]))
  .replace(/<\/head>/, `<link rel="canonical" href="${todayUrl}" />\n</head>`));

// the rooms, as the site's own paths (see pathOf in main.js)
const rooms = [
  ...museumPlan(cat, TOWER, HOUSES, GOLDEN, BAY_HOUSES).map((room) => room.path),
  "/building",
  "/credits",
  "/works",
  "/search",
  "/today",
];
const addresses = [`${ORIGIN}/`, ...rooms.map((p) => ORIGIN + p), ...ids.map((id) => ORIGIN + crestPath(id))];
writeFileSync(
  path.join(publicDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` + addresses.map((loc) => `  <url><loc>${loc}</loc></url>`).join("\n") + `\n</urlset>\n`,
);
console.log(`public/mon: ${ids.length} pages, public/sitemap.xml: ${addresses.length} addresses`);
