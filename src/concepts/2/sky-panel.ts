// "In the sky": the Sun, Moon, planets or stars a crest shares its name with, drawn in lines. The drawings were made at build time (scripts/make-sky.mjs).
import { esc, ruby } from "./core.js";
import { lang, t, type MessageKey } from "./i18n/index.js";
import { SKY_READINGS } from "./names.js";
import { openPanel } from "./panel.js";
import sky from "./data/sky.js";

import type { ReadableName } from "./data/schema.js";

export async function openSkyPanel(id: string, { ja, reading }: ReadableName) {
  const group = sky.crests[id];
  if (!group) return;
  const ids = sky.groups[group];
  if (!ids) return;
  const art = await Promise.all(ids.map((f) => import(`./data/sky/${f}.js`).then(({ default: drawing }: { default: unknown }) => typeof drawing === "string" ? drawing : "")));
  const figures = ids.map((f, i) => {
    const label = t(`sky.fig.${f}` as MessageKey);
    const [name, kana] = SKY_READINGS[f] ?? [];
    const caption = lang() === "ja" && name && (label === name || label.startsWith(name + "\uFF08"))
      ? ruby(name, kana) + esc(label.slice(name.length))
      : esc(label);
    return `<figure><div class="sk-art" role="img" aria-label="${esc(label)}">${art[i]}</div><figcaption>${caption}</figcaption></figure>`;
  });
  openPanel("sky-panel", `<h2><span lang="ja">${ruby(ja, reading)}</span><small>${t("sky.title")}</small></h2>`,
    `<p class="sk-about">${t(`sky.about.${group}` as MessageKey)}</p><div class="sk-figs">${figures.join("")}</div><p class="info-credit">${t("sky.credit")}</p>`);
}
