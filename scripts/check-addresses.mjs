import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import catalogue from "../concepts/2/catalogue.js";
import { crestAt, crestPath, ORIGIN, searchPath } from "../concepts/2/names.js";

const read = (path) => readFileSync(new URL(`../public${path}`, import.meta.url), "utf8");
const sitemap = read("/sitemap.xml");
const expected = new Set();
for (const [id, crest] of Object.entries(catalogue.crests)) {
  const no = crest[4];
  const path = `/mon/${no}/${id}`;
  assert.equal(crestPath(id), path);
  for (const form of [path, `/mon/${no}`, `/mon/${id}`]) assert.equal(crestAt(form), id, form);
  const canonical = ORIGIN + path;
  const html = read(path + ".html");
  assert(html.includes(`<link rel="canonical" href="${canonical}" />`), path);
  assert(html.includes(`<meta property="og:url" content="${canonical}" />`), path);
  const heading = /<h1 lang="ja"[^>]*>(.*?)<\/h1>/.exec(html)?.[1];
  const [, name, reading] = crest;
  const expectedHeading = reading && /\p{Script=Han}/u.test(name) ? `<ruby>${name}<rt>${reading}</rt></ruby>` : name;
  assert.equal(heading, expectedHeading, path);
  assert(!/<(?:ruby|rt)\b/.test(html.split("</head>")[0]), path);
  expected.add(canonical);
}
const listed = [...sitemap.matchAll(/<loc>([^<]+\/mon\/[^<]+)<\/loc>/g)].map((match) => match[1]);
assert.equal(listed.length, expected.size);
assert.deepEqual(new Set(listed), expected);
const monFiles = readdirSync(new URL("../public/mon", import.meta.url), { recursive: true }).filter((file) => file.endsWith(".html"));
assert.deepEqual(new Set(monFiles.map((file) => `${ORIGIN}/mon/${file.slice(0, -5)}`)), expected);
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

const searchUrl = `${ORIGIN}/search`;
assert(read("/search.html").includes(`<link rel="canonical" href="${searchUrl}" />`));
assert(sitemap.includes(`<loc>${searchUrl}</loc>`));
assert.equal(searchPath(""), "/search");
const text = "裏山吹 & kerria + #";
assert.equal(new URL(searchPath(text), ORIGIN).searchParams.get("q"), text);
console.log("Static search page, sitemap and query encoding checked");

const todayUrl = `${ORIGIN}/today`;
const todayPage = read("/today-page.html");
assert(todayPage.includes(`<link rel="canonical" href="${todayUrl}" />`));
assert(todayPage.includes('<main class="today">'));
assert(!read("/index.html").includes('<main class="today">'));
assert(sitemap.includes(`<loc>${todayUrl}</loc>`));
const { rewrites } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
assert.equal(rewrites.find((route) => route.source === "/today")?.destination, "/today-page");
console.log("Static Today page, rewrite and sitemap checked");
