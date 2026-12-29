import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import catalogue from "../concepts/2/catalogue.js";
import { crestAt, crestPath, ORIGIN, searchPath } from "../concepts/2/names.js";
import { surnames } from "../concepts/2/data/surnames.js";
import { kameiAt, kameiPath } from "../concepts/2/kamei.js";
import { DEFAULT, LANGUAGES, pathIn, splitPath } from "../concepts/2/i18n/languages.js";

const read = (path) => readFileSync(new URL(`../public${path}`, import.meta.url), "utf8");
const sitemap = read("/sitemap.xml");
const codes = LANGUAGES.filter((l) => l.enabled).map((l) => l.code);
const crestLanguages = [DEFAULT, "ja"];
const expected = new Set();
for (const [id, crest] of Object.entries(catalogue.crests)) {
  const no = crest[4];
  const path = `/mon/${no}/${id}`;
  assert.equal(crestPath(id), path);
  for (const form of [path, `/mon/${no}`, `/mon/${id}`]) assert.equal(crestAt(form), id, form);
  for (const code of crestLanguages) {
    const canonical = ORIGIN + pathIn(code, path);
    const html = read(pathIn(code, path) + ".html");
    assert(html.includes(`<html lang="${code}"`), canonical);
    assert(html.includes(`<link rel="canonical" href="${canonical}" />`), canonical);
    assert(html.includes(`<meta property="og:url" content="${canonical}" />`), canonical);
    const heading = /<h1 lang="ja"[^>]*>(.*?)<\/h1>/.exec(html)?.[1];
    const [, name, reading] = crest;
    const expectedHeading = reading && /\p{Script=Han}/u.test(name) ? `<ruby>${name}<rt>${reading}</rt></ruby>` : name;
    assert.equal(heading, expectedHeading, canonical);
    assert(!/<(?:ruby|rt)\b/.test(html.split("</head>")[0]), canonical);
    expected.add(canonical);
  }
}
const listed = [...sitemap.matchAll(/<loc>([^<]+\/mon\/[^<]+)<\/loc>/g)].map((match) => match[1]);
assert.equal(listed.length, expected.size);
assert.deepEqual(new Set(listed), expected);
for (const code of codes) {
  const folder = new URL(`../public${code === DEFAULT ? "" : `/${code}`}/mon`, import.meta.url);
  if (!crestLanguages.includes(code)) {
    assert(!existsSync(folder), `${code} has crest pages`);
    continue;
  }
  const monFiles = readdirSync(folder, { recursive: true }).filter((file) => file.endsWith(".html"));
  assert.deepEqual(new Set(monFiles.map((file) => ORIGIN + pathIn(code, `/mon/${file.slice(0, -5)}`))), new Set([...expected].filter((url) => splitPath(new URL(url).pathname).code === code)));
}
const { redirects } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
for (const [old, id] of Object.entries(catalogue.renamed)) {
  assert.equal(crestAt(`/mon/${old}`), id, old);
  assert.equal(redirects.find((route) => route.source === `/mon/:no/${old}`)?.destination, `/mon/:no/${id}`, old);
}
for (const { source, destination } of redirects) assert(!/[*+?]/.test(source + destination), `${source}: name each part, or an empty one leaves a trailing slash`);
assert.equal(crestAt("/mon/0"), null);
assert.equal(crestAt("/mon/constructor"), null);
assert.equal(crestAt("/mon/885/ura-yamabuki/extra"), null);
console.log(`${expected.size} canonical crest pages and their aliases checked`);

// Each page gives its own address and the addresses in the other languages.
const PAGES = [["/", "/index.html"], ["/search", "/search.html"], ["/today", "/today-page.html"], ["/kamei", "/kamei.html"]];
for (const code of codes) {
  for (const [address, file] of PAGES) {
    const url = ORIGIN + pathIn(code, address);
    const html = read((code === DEFAULT ? "" : `/${code}`) + file);
    assert(html.includes(`<html lang="${code}"`), url);
    assert(html.includes(`<link rel="canonical" href="${url}" />`), url);
    assert(/<title>[^<]+<\/title>/.test(html) && /<meta name="description" content="[^"]+"/.test(html), url);
    for (const other of codes) assert(html.includes(`<link rel="alternate" hreflang="${other}" href="${ORIGIN}${pathIn(other, address)}" />`), url);
    assert(html.includes(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}${address}" />`), url);
    assert(sitemap.includes(`<loc>${url}</loc>`), url);
    assert.equal(html.includes('<main class="today">'), address === "/today", url);
  }
}
for (const name of surnames) {
  const address = kameiPath(name);
  for (const form of [address, `/kamei/${name.no}`, `/kamei/${name.ja}`]) assert.equal(kameiAt(form), name, form);
  for (const code of crestLanguages) {
    const local = pathIn(code, address);
    const html = read(local + ".html");
    assert(html.includes(`<html lang="${code}"`), local);
    assert(html.includes(`<link rel="canonical" href="${ORIGIN}${local}" />`), local);
    assert(html.includes(`<meta property="og:url" content="${ORIGIN}${local}" />`), local);
    assert(html.includes(`${name.ja} ${name.romaji}`), local);
    assert(sitemap.includes(`<loc>${ORIGIN}${local}</loc>`), local);
  }
}
assert.equal(searchPath(""), "/search");
const text = "裏山吹 & kerria + #";
assert.equal(new URL(searchPath(text), ORIGIN).searchParams.get("q"), text);
console.log("Static search page, sitemap and query encoding checked");

const { rewrites } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
assert.equal(rewrites.find((route) => route.source === "/today")?.destination, "/today-page");
// vercel.json names the languages one by one: each rewrite and redirect has its copy under a language, so every address works under each
const under = `/:lang(${codes.filter((code) => code !== DEFAULT).join("|")})`;
for (const { source, destination } of rewrites.filter((route) => !route.source.startsWith("/:lang"))) {
  const copy = rewrites.find((route) => route.source === under + source);
  assert.equal(copy?.destination, destination === "/" ? "/:lang" : `/:lang${destination}`, source);
}
for (const { source, destination } of redirects.filter((route) => !route.source.startsWith("/:lang"))) {
  assert.equal(redirects.find((route) => route.source === under + source)?.destination, `/:lang${destination}`, source);
}
console.log(`${codes.length} languages: entrance, search, Today and Hall of Names pages, sitemap, rewrites and redirects checked`);
