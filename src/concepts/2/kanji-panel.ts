// "Write the name": each kanji of a crest's name with its readings, its meaning (English and French only: the data has no other language) and its stroke order.
// The readings come from data/kanji.js (made at build time from jisho); the stroke order is fetched from jisho when the panel opens.
import { esc, ruby } from "./core.js";
import { lang, t, type MessageKey } from "./i18n/index.js";
import { openPanel } from "./panel.js";

import type { PackedStrokes } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.13.0/dist/strokes.js";
import type { ReadableName } from "./data/schema.js";

const STROKES = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.13.0/dist/strokes.js";
const HAN = /\p{Script=Han}/u;

export async function openKanjiPanel({ ja: name, reading }: ReadableName) {
  const chars = [...new Set([...name].filter((c) => HAN.test(c)))];
  const first = chars[0];
  if (!first) return;
  const { default: data } = await import("./data/kanji.js");
  let strokes: typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/jisho@2.13.0/dist/strokes.js") | null = null;
  let table: PackedStrokes | null = null;
  const loading = import(/* @vite-ignore */ STROKES).then(async (module) => {
    strokes = module;
    table = await module.loadStrokes(chars.join(""));
  }).catch(() => null);

  const meaningsOf = (k: string) => {
    const note = data.overrides.find(([kanji, words]) => kanji === k && words.some((w) => name.includes(w)));
    const code = lang();
    if (code !== "fr" && code !== "en") return { list: [], here: false };
    if (note) return { list: note[code === "fr" ? 3 : 2], here: true };
    return { list: data.kanji[k]?.[code === "fr" ? 4 : 3] ?? [], here: false };
  };
  const row = (key: string, value: string) => (value ? `<div><dt>${t(key as MessageKey)}</dt><dd>${value}</dd></div>` : "");
  const detail = (k: string) => {
    const d = data.kanji[k];
    const { list, here } = meaningsOf(k);
    const facts = d
      ? `<dl>${row("kanji.on", d[1].map((r) => `<span lang="ja">${esc(r)}</span>`).join(" "))}${row("kanji.kun", d[2].map((r) => `<span lang="ja">${esc(r)}</span>`).join(" "))}${row(here ? "kanji.inName" : "kanji.meaning", list.map(esc).join("; "))}</dl><p class="kj-count">${t("kanji.strokes", { n: d[0] })}</p>`
      : `<p>${t("kanji.noData")}</p>`;
    return `<div class="kj-draw"></div><div class="kj-facts">${facts}</div>`;
  };

  const dialog = openPanel("kanji-panel", `<h2><span lang="ja">${ruby(name, reading)}</span><small>${t("kanji.title")}</small></h2>`,
    `<div class="kj-chips" role="group" aria-label="${esc(t("kanji.pick"))}">${chars.map((k, i) => `<button type="button" lang="ja" data-k="${k}" aria-pressed="${i === 0}">${esc(k)}</button>`).join("")}</div><div class="kj-detail"></div><p class="info-credit">${t("kanji.credit")}</p>`);
  const box = dialog.querySelector(".kj-detail")!;
  let chosen = first;
  async function draw() {
    const holder = box.querySelector(".kj-draw");
    await loading;
    if (!holder?.isConnected) return;
    const paths = strokes && table ? strokes.strokesOf(table, chosen) : [];
    holder.innerHTML = strokes && paths.length
      ? `${strokes.strokeOrderSvg(paths, { size: 180, numbers: true, strokeMs: 450, color: "#141414", label: t("kanji.strokeLabel", { kanji: chosen }) })}<button type="button" class="kj-again">${t("kanji.replay")}</button>`
      : `<p class="kj-none">${t("kanji.noStrokes")}</p>`;
  }
  const show = (k: string) => {
    chosen = k;
    for (const b of dialog.querySelectorAll<HTMLButtonElement>(".kj-chips button")) b.setAttribute("aria-pressed", String(b.dataset.k === k));
    box.innerHTML = detail(k);
    draw();
  };
  dialog.querySelector(".kj-chips")!.addEventListener("click", (event) => {
    const key = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-k]")?.dataset.k : undefined;
    if (key) show(key);
  });
  box.addEventListener("click", (event) => event.target instanceof Element && event.target.closest(".kj-again") && draw());
  show(chosen);
}
