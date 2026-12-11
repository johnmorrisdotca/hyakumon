// A test language, never offered and never released: every English phrase made about half as long again, with accents, to see where a longer language would break the layout.
import en from "./en.js";

const accent: Readonly<Record<string, string>> = { a: "á", e: "é", i: "í", o: "ö", u: "ü", A: "Á", E: "É", I: "Í", O: "Ö", U: "Ü" };
const stretch = (text: string) =>
  text
    .split(" ")
    .map((word) => (/^\{\w+\}$/.test(word) ? word : word.replace(/\{\w+\}/g, (m) => m) + (/\{/.test(word) ? "" : word.slice(0, Math.ceil(word.length / 2)).toLowerCase())))
    .map((word) => (/\{/.test(word) ? word : word.replace(/[aeiouAEIOU]/g, (c) => accent[c] ?? c)))
    .join(" ");
export default Object.fromEntries(Object.entries(en).map(([key, text]) => [key, stretch(text)]));
