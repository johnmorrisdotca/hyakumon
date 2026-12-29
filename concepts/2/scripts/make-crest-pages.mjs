// Writes the pages of every language and public/sitemap.xml. English is at the top of public/, every other language under public/<code>/.
// Each language has its entrance, search and Today pages, each with its words already in it. English and Japanese have a page for every crest
// (mon/<no>/<id>.html); the other languages' crest addresses are answered by that language's entrance, which keeps the number of files small.
// Each page is made from the entrance page (public/index.html, made by scripts/release.py) with its own title, description, preview picture and address.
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
const { surnames } = await import("../data/surnames.js");
const { kameiPath } = await import("../kamei.js");
const { DEFAULT, LANGUAGES, pathIn } = await import("../i18n/languages.js");
const codes = LANGUAGES.filter((l) => l.enabled).map((l) => l.code);
const words = Object.fromEntries(await Promise.all(codes.map(async (code) => [code, (await import(`../i18n/${code}.js`)).default])));
const CREST_PAGE_LANGUAGES = [DEFAULT, "ja"];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pad = (n, width = 3) => String(n).padStart(width, "0");

const family = {};
for (const [fIndex, f] of cat.families.entries()) {
  for (const [i, id] of f.crests.entries()) family[id] = { ...f, place: `${pad(fIndex + 1)}–${pad(i + 1, 2)}` };
}
const ids = Object.keys(cat.crests).sort((a, b) => cat.crests[a][4] - cat.crests[b][4]);

const template = readFileSync(path.join(publicDir, "index.html"), "utf8");
const todayTemplate = readFileSync(path.join(here, "../today-page.html"), "utf8");
if (!template.includes('<meta name="viewport"') || !template.includes('<section id="splash"')) throw new Error("public/index.html is not the page this expects: run scripts/release.py first");

/** The entrance's own title and description. English and Japanese have a sentence written for the page; the others say the entrance poster's sentence. */
const entrance = (code) => {
  const say = words[code];
  if (code === "en") return { title: "百紋 Hyakumon — a gallery of Japanese family crests", description: "A quiet white gallery where Japanese family crests hang framed and draw themselves when you turn to them.", card: "A gallery of Japanese family crests, each drawn before your eyes with compass and ruler." };
  const title = `百紋 Hyakumon — ${say["splash.top"]}`;
  if (code === "ja") return { title, description: "白い展示室で、家紋が描かれていくようすを楽しめます。", card: "家紋の展示室。" };
  return { title, description: say["splash.tag"] };
};

/** A page's own words, written in before any script runs: the same attributes translatePage fills in the browser, and the links inside the site. */
const inLanguage = (html, code) => {
  const say = words[code];
  const said = (key) => {
    if (!(key in say)) throw new Error(`${code} has no "${key}"`);
    return esc(say[key]);
  };
  const title = code === "en" ? said("lang.title") : `${said("lang.title")} · Language`;
  const short = LANGUAGES.find((l) => l.code === code).short;
  return html
    .replace(/<html lang="en"/, `<html lang="${code}"`)
    .replace(/(<[a-z][^>]*\sdata-t="([\w.-]+)"[^>]*>)[^<]*(?=<\/)/g, (_, tag, key) => tag + said(key))
    .replace(/<[a-z][^>]*\sdata-(?:aria|title|label|placeholder)="[^>]*>/g, (tag) => {
      const key = (name) => new RegExp(`\\sdata-${name}="([\\w.-]+)"`).exec(tag)?.[1];
      const set = (text, attribute, value) => text.replace(new RegExp(`(\\s${attribute}=")[^"]*(")`), (_, a, b) => a + value + b);
      const shortcut = /\sdata-key="([^"]*)"/.exec(tag)?.[1];
      const tooltip = (name) => (shortcut ? `${said(name)} (${shortcut})` : said(name));
      let out = tag;
      if (key("aria")) out = set(out, "aria-label", said(key("aria")));
      if (key("title")) out = set(out, "title", tooltip(key("title")));
      if (key("label")) out = set(set(out, "aria-label", said(key("label"))), "title", tooltip(key("label")));
      if (key("placeholder")) out = set(out, "placeholder", said(key("placeholder")));
      return out;
    })
    .replace(/(data-lang-button aria-label=")[^"]*(" title=")[^"]*(">.*?<span>)[^<]*(<\/span>)/g, (_, a, b, c, d) => `${a}${short} · ${title}${b}${title}${c}${short}${d}`)
    .replace(/ href="(\.\/|\/book|\/building|\/today)"/g, (_, to) => ` href="${pathIn(code, to === "./" ? "/" : to)}"`);
};

/** The address of a page in one language, and the links that name it in every language that has the page. */
const links = (code, address, languages = codes) => [
  `<link rel="canonical" href="${ORIGIN}${pathIn(code, address)}" />`,
  ...languages.map((other) => `<link rel="alternate" hreflang="${other}" href="${ORIGIN}${pathIn(other, address)}" />`),
  `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${address}" />`,
].join("\n");

// everything a page says about itself is taken out, and each page says its own
const unnamed = (html) => html
  .replace(/<title[^>]*>[^<]*<\/title>\n?/, "")
  .replace(/<meta (?:property="og:(?:title|description|url)[^"]*"|name="description")[^>]*>\n?/g, "")
  .replace(/<link rel="canonical"[^>]*>\n?/, "");
const named = (html, code, address, { title, description, card = description, heading = title, languages = codes }) => {
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    links(code, address, languages),
    `<meta property="og:title" content="${esc(heading)}" />`,
    `<meta property="og:description" content="${esc(card)}" />`,
    `<meta property="og:url" content="${ORIGIN}${pathIn(code, address)}" />`,
  ].join("\n");
  return unnamed(html).replace(/(<meta name="viewport"[^>]*>\n?)/, (_, viewport) => `${viewport}${head}\n`);
};
const write = (code, file, html) => {
  const to = path.join(publicDir, code === DEFAULT ? "" : code, file);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, html);
};

// everything an entrance says about its preview picture is taken out of a crest's page, and each crest says its own
const bare = (html) => unnamed(html)
  .replace(/<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\n?/g, "")
  .replace(/<base [^>]*>\n?/, "");

const mon = path.join(publicDir, "mon");
mkdirSync(mon, { recursive: true });
for (const old of readdirSync(mon, { withFileTypes: true })) {
  if (old.name.endsWith(".html") || (old.isDirectory() && /^\d+$/.test(old.name))) {
    rmSync(path.join(mon, old.name), { recursive: old.isDirectory() });
  }
}
for (const code of codes) if (code !== DEFAULT) rmSync(path.join(publicDir, code), { recursive: true, force: true });

for (const code of codes) {
  const say = words[code];
  const page = inLanguage(template, code);
  const own = entrance(code);
  write(code, "index.html", named(page, code, "/", { ...own, heading: "百紋 Hyakumon" }));
  write(code, "search.html", named(page, code, "/search", { ...own, title: `${say["finder.searchLabel"]} · Hyakumon`, heading: say["finder.searchLabel"] }));
  write(code, "today-page.html", named(inLanguage(todayTemplate, code), code, "/today", { ...own, title: say["today.page"] }));
  const hall = { title: `${say["kamei.title"]} · Hyakumon`, description: say["kamei.intro"] };
  write(code, "kamei.html", named(page, code, "/kamei", hall));
  if (!CREST_PAGE_LANGUAGES.includes(code)) continue;

  for (const name of surnames) {
    const address = kameiPath(name);
    const title = `${name.ja} ${name.romaji} · ${hall.title}`;
    const description = `${name.ja} (${name.reading}) · ${name.crests.length ? say["kamei.crests"] : say["building.coming"]}`;
    write(code, `${address}.html`, named(page, code, address, { title, description, languages: CREST_PAGE_LANGUAGES }));
  }

  const plain = bare(page);
  for (const id of ids) {
    const [en, ja, reading, , no] = cat.crests[id];
    const f = family[id];
    const address = crestPath(id);
    const url = ORIGIN + pathIn(code, address);
    const title = code === "ja" ? `${ja}｜百紋 Hyakumon` : `${ja} ${en}｜百紋 Hyakumon`;
    const description = code === "ja"
      ? `${f.ja}の家紋「${ja}」（${reading}）。百紋のNo.${pad(no)}で、コンパスと定規で描かれる様子を見られます。`
      : `${en} (${ja}, ${reading}): crest № ${pad(no)} in the ${f.en} family (${f.ja}). Watch it drawn with compass and ruler.`;
    const head = [
      `<title>${esc(title)}</title>`,
      `<base href="/">`,
      `<meta name="description" content="${esc(description)}" />`,
      links(code, address, CREST_PAGE_LANGUAGES),
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${ORIGIN}/og/${id}.png" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:type" content="website" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ].join("\n");
    const crest = plain
      .replace(/(<meta name="viewport"[^>]*>\n?)/, (_, viewport) => `${viewport}${head}\n`)
      .replace('<section id="splash"', '<section id="splash" hidden')
      .replace('<section class="xposter" id="xposter" hidden></section>', () =>
        `<section class="xposter" id="xposter"><header class="crest-heading"><h1 lang="ja" style="--chars:${[...ja].length}">${ruby(ja, reading)}</h1>${code === "ja" ? "" : `<p>${esc(en)}</p>`}</header></section>`);
    write(code, `${address}.html`, crest);
  }
}

// the rooms, as the site's own paths (see pathOf in main.js): they have no file of their own, and are listed at their English address
const rooms = [
  ...museumPlan(cat, TOWER, HOUSES, GOLDEN, BAY_HOUSES).map((room) => room.path),
  "/building",
  "/credits",
  "/works",
];
const inEvery = (languages, address) => languages.map((code) => ORIGIN + pathIn(code, address));
const addresses = [
  ...["/", "/search", "/today", "/kamei"].flatMap((address) => inEvery(codes, address)),
  ...surnames.flatMap((name) => inEvery(CREST_PAGE_LANGUAGES, kameiPath(name))),
  ...rooms.map((p) => ORIGIN + p),
  ...ids.flatMap((id) => inEvery(CREST_PAGE_LANGUAGES, crestPath(id))),
];
writeFileSync(
  path.join(publicDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` + addresses.map((loc) => `  <url><loc>${loc}</loc></url>`).join("\n") + `\n</urlset>\n`,
);
console.log(`${codes.length} languages, ${ids.length} crest pages in ${CREST_PAGE_LANGUAGES.join(" and ")}, public/sitemap.xml: ${addresses.length} addresses`);
