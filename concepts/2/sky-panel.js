// "In the sky": the Sun, Moon, planets or stars a crest shares its name with, drawn in lines. The drawings were made at build time (scripts/make-sky.mjs).
import { esc, ruby } from "./core.js";
import { t } from "./i18n/index.js";
import { openPanel } from "./panel.js";
import sky from "./data/sky.js";

export async function openSkyPanel(id, { ja, reading }) {
  const group = sky.crests[id];
  if (!group) return;
  const ids = sky.groups[group];
  const art = await Promise.all(ids.map((f) => import(`./data/sky/${f}.js`).then((m) => m.default)));
  openPanel("sky-panel", `<h2><span lang="ja">${ruby(ja, reading)}</span><small>${t("sky.title")}</small></h2>`,
    `<p class="sk-about">${t(`sky.about.${group}`)}</p><div class="sk-figs">${ids.map((f, i) => `<figure><div class="sk-art" role="img" aria-label="${esc(t(`sky.fig.${f}`))}">${art[i]}</div><figcaption>${t(`sky.fig.${f}`)}</figcaption></figure>`).join("")}</div><p class="info-credit">${t("sky.credit")}</p>`);
}
