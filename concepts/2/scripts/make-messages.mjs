// Turns messages/<language>/<topic>.json into the modules the site loads: src/concepts/2/i18n/<language>.ts, one flat table of dotted keys each.
// The English is the source: its keys are the type every t() call is checked against.
//   node concepts/2/scripts/make-messages.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const messages = new URL("../../../messages/", import.meta.url);
const flat = (tree, prefix) => Object.entries(tree).flatMap(([name, value]) => (typeof value === "string" ? [[`${prefix}.${name}`, value]] : flat(value, `${prefix}.${name}`)));

for (const code of readdirSync(messages).filter((name) => !name.startsWith("."))) {
  const folder = new URL(`${code}/`, messages);
  const words = Object.fromEntries(
    readdirSync(folder).filter((name) => !name.startsWith(".")).sort().flatMap((file) => flat(JSON.parse(readFileSync(new URL(file, folder), "utf8")), file.slice(0, -".json".length))),
  );
  const check = code === "en" ? "" : ` satisfies Record<keyof typeof import("./en.js").default, string>`;
  writeFileSync(fileURLToPath(new URL(`../../../src/concepts/2/i18n/${code}.ts`, import.meta.url)), `// Made from messages/${code} by concepts/2/scripts/make-messages.mjs: change the words there.\nexport default ${JSON.stringify(words, null, 2)}${check};\n`);
}
