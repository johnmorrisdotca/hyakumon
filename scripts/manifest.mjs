import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export async function readManifest(source) {
  if (!source) throw new Error("Supply a package version or a local manifest JSON with families and chapters.");
  if (!/^\d+\.\d+\.\d+$/.test(source)) {
    const data = JSON.parse(readFileSync(source, "utf8"));
    if (!data.families || !data.chapters) {
      const module = readFileSync(join(dirname(source), "manifest.js"), "utf8");
      Object.assign(data, motifData(module));
    }
    return data;
  }
  const base = `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@${source}/dist`;
  const load = async (file) => {
    const response = await fetch(`${base}/${file}`);
    if (!response.ok) throw new Error(`${response.status} retrieving ${response.url}`);
    return response.text();
  };
  const [json, module] = await Promise.all([load("manifest.json"), load("manifest.js")]);
  return { ...JSON.parse(json), ...motifData(module) };
}

// The JSON export contains crest records. The package's adjacent module also carries its motif families and chapters.
function motifData(module) {
  const read = (name) => {
    const value = module.match(new RegExp(`^var ${name} = (.+);$`, "m"))?.[1];
    if (!value) throw new Error(`Missing ${name} in the package manifest module`);
    return JSON.parse(value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (literal) => {
      if (literal.startsWith('"')) return literal;
      const text = literal.slice(1, -1).replace(/\\'|\\.|"/g, (token) => token === "\\'" ? "'" : token === '"' ? '\\"' : token);
      return `"${text}"`;
    }));
  };
  return { chapters: read("CHAPTER_LIST"), families: read("FAMILY_LIST") };
}
