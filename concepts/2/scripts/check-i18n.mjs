// Checks the site's words, messages/<language>/<topic>.json. It fails when:
//   - a language lacks a key, has one English does not have, or a file says a key twice;
//   - a phrase's {placeholders} differ from the English, or it holds < > & or a straight double quote;
//   - a key the code asks for is not in the English, or an English key is not used anywhere;
//   - the pages' own English (what shows before the script runs) differs from the messages;
//   - the app files still hold a Japanese character, a bi( call or a bare English label outside the dictionaries and the data files.
//   pnpm build && pnpm lint:i18n
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const fail = (message) => problems.push(message);

const { LANGUAGES, DEFAULT } = await import(pathToFileURL(path.join(root, "i18n/languages.js")).href);
const messages = path.resolve(root, "../../messages");
/** One file's phrases as dotted keys. Read as a syntax tree, so that a key said twice is seen. */
const readTopic = (code, file) => {
  const source = ts.parseJsonText(file, readFileSync(path.join(messages, code, file), "utf8"));
  if (source.parseDiagnostics.length) fail(`${code}/${file}: not JSON`);
  const words = [];
  const walk = (node, prefix) => {
    const seen = new Set();
    for (const property of node.properties) {
      const name = property.name.text;
      const key = `${prefix}.${name}`;
      if (seen.has(name)) fail(`${code}/${file}: "${key}" is said twice`);
      seen.add(name);
      if (ts.isObjectLiteralExpression(property.initializer)) walk(property.initializer, key);
      else words.push([key, ts.isStringLiteral(property.initializer) ? property.initializer.text : null]);
    }
  };
  walk(source.statements[0].expression, file.slice(0, -".json".length));
  return words;
};
const load = (code) => Object.fromEntries(readdirSync(path.join(messages, code)).filter((name) => !name.startsWith(".")).flatMap((file) => readTopic(code, file)));
const english = load(DEFAULT);
const keys = Object.keys(english);
const holes = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

// ---- every language against the English
const codes = readdirSync(messages).filter((name) => !name.startsWith("."));
for (const language of LANGUAGES) if (language.enabled && !codes.includes(language.code)) fail(`${language.code} is enabled but messages/${language.code} does not exist`);
for (const code of codes) {
  if (!LANGUAGES.some((l) => l.code === code)) fail(`messages/${code} is not in LANGUAGES`);
  const words = load(code);
  for (const key of keys) if (!(key in words)) fail(`${code}: missing "${key}"`);
  for (const key of Object.keys(words)) if (!(key in english)) fail(`${code}: extra "${key}"`);
  for (const key of keys) {
    const text = words[key];
    if (typeof text !== "string" || !text.trim()) {
      if (key in words) fail(`${code}: "${key}" is empty`);
      continue;
    }
    if (holes(text) !== holes(english[key])) fail(`${code}: "${key}" has placeholders {${holes(text)}}, English has {${holes(english[key])}}`);
    if (/[<>&"]/.test(text)) fail(`${code}: "${key}" holds < > & or a double quote`);
  }
}

// ---- the code against the dictionary
const read = (file) => readFileSync(path.join(root, file), "utf8");
const src = path.resolve(root, "../../src/concepts/2");
const DATA = new Set(["catalogue.ts", "halls.ts", "works.ts", "names.ts"]);
const code = readdirSync(src).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts") && !DATA.has(f));
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));
const text = Object.fromEntries([
  ...code.map((file) => [file, readFileSync(path.join(src, file), "utf8")]),
  ...pages.map((file) => [file, read(file)]),
]);
const everything = Object.values(text).join("\n");
const asked = new Set();
for (const m of everything.matchAll(/\bt\(\s*["'`]([\w.]+)["'`]/g)) asked.add(m[1]);
for (const m of everything.matchAll(/data-(?:t|label|aria|title|placeholder)="([\w.]+)"/g)) asked.add(m[1]);
for (const m of everything.matchAll(/\blabel:\s*"([\w.]+)"/g)) asked.add(m[1]);
for (const key of asked) if (!(key in english)) fail(`the code asks for "${key}", which the English does not have`);
const prefixes = [...everything.matchAll(/`([\w.]+)\$\{/g)].map((m) => m[1]);
const quoted = (key) => everything.includes(`"${key}"`) || everything.includes(`'${key}'`);
for (const key of keys) if (!asked.has(key) && !prefixes.some((p) => key.startsWith(p)) && !quoted(key)) fail(`"${key}" is in the English but nothing uses it`);

// ---- what each page says before the script runs is the English
for (const file of pages) {
  for (const m of text[file].matchAll(/data-t="([\w.]+)"[^>]*>([^<]*)</g)) if (english[m[1]] !== m[2]) fail(`${file}: "${m[1]}" reads "${m[2]}", the English says "${english[m[1]]}"`);
  for (const [tag] of text[file].matchAll(/<[^>]*data-(?:label|aria|title)="[\w.]+"[^>]*>/g)) {
    const label = /aria-label="([^"]*)"/.exec(tag)?.[1];
    const title = /\stitle="([^"]*)"/.exec(tag)?.[1]?.replace(/ \([^)]*\)$/, "");
    const said = (attribute, written) => {
      const key = new RegExp(`data-${attribute}="([\\w.]+)"`).exec(tag)?.[1];
      if (key && written !== undefined && written !== english[key]) fail(`${file}: "${key}" is written "${written}", the English says "${english[key]}"`);
    };
    said("aria", label);
    said("title", title);
    said("label", label);
    said("label", title);
  }
}

// ---- nothing is said in the code itself
const strip = (source, file) => {
  let body = source;
  if (file.endsWith(".html")) body = body.replace(/<head>[\s\S]*?<\/head>/, "");
  return body.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
};
const CJK = /[぀-ヿ㐀-鿿＀-￯]/;
for (const [file, source] of Object.entries(text)) {
  const lines = strip(source, file).split("\n");
  lines.forEach((line, i) => {
    if (/\bbi\(/.test(line)) fail(`${file}: a bi( call is left: ${line.trim().slice(0, 90)}`);
    if (CJK.test(line.replaceAll("百紋", ""))) fail(`${file}: Japanese in the code: ${line.trim().slice(0, 90)}`);
  });
}

// a capitalised English word or phrase between two tags, and not under a data-t, is a label typed into the page
const BRAND_WORDS = new Set(["HYAKUMON", "GitHub", "Hyakumon"]);
for (const [file, source] of Object.entries(text)) {
  const body = strip(source, file);
  for (const m of body.matchAll(/>([A-Z][A-Za-z ,.'-]{2,})</g)) {
    const before = body.slice(Math.max(0, m.index - 160), m.index);
    if (BRAND_WORDS.has(m[1].trim()) || /data-t="[\w.]+"[^>]*$/.test(before)) continue;
    fail(`${file}: English typed into the page: "${m[1].trim()}"`);
  }
}

if (problems.length) {
  console.error(`check-i18n: ${problems.length} problem${problems.length === 1 ? "" : "s"}\n` + problems.map((p) => `  ${p}`).join("\n"));
  process.exit(1);
}
console.log(`check-i18n: ${keys.length} keys, ${codes.length} languages (${LANGUAGES.filter((l) => l.enabled).map((l) => l.code).join(", ")} on), no gaps`);
