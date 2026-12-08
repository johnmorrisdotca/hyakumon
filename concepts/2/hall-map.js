// A house's home area on a map of Japan: the prefecture lit and a pin at the seat town. The map's data (chizu's prefectures, kuni's towns) is fetched when a plaque asks for it.
import { esc } from "./core.js";
import { lang, t } from "./i18n/index.js";
import { openPanel } from "./panel.js";

let data = null;
const load = () => (data ??= import("./data/japan-map.js").then((module) => module.default));

/** A name in Japanese and, in the other languages, in romaji beside it. */
const named = (ja, ro) => (lang() === "ja" || !ro ? `<b lang="ja">${esc(ja)}</b>` : `<b lang="ja">${esc(ja)}</b> ${esc(ro)}`);

export async function openHouseMap(house) {
  const map = await load();
  const seat = map.houses[house.ja];
  if (!seat) return;
  const prefecture = seat.pref ? map.prefectures[seat.pref] : null;
  const plainName = (ja, ro) => (lang() === "ja" ? ja : `${ro} ${ja}`);
  const label = prefecture ? t("house.mapLabel", { prefecture: plainName(prefecture.ja, prefecture.en), town: plainName(seat.town.ja, seat.town.en) }) : t("house.mapLabelNone");
  const drawing =
    `<svg class="hm-map" viewBox="${map.viewBox}" role="img" aria-label="${esc(label)}">` +
    Object.entries(map.prefectures).map(([code, p]) => `<path d="${p.d}"${code === seat.pref ? ' class="lit"' : ""}/>`).join("") +
    (prefecture ? `<circle class="hm-halo" cx="${seat.x}" cy="${seat.y}" r="24"/><circle class="hm-pin" cx="${seat.x}" cy="${seat.y}" r="9"/>` : "") +
    `</svg>`;
  const row = (key, value) => `<div><dt>${t(key)}</dt><dd>${value}</dd></div>`;
  const facts = prefecture
    ? `<dl>${row("house.mapHome", named(prefecture.ja, prefecture.en))}${row("house.mapSeat", named(seat.town.ja, seat.town.en))}${seat.old ? row("house.mapOld", named(seat.old.ja, seat.old.ro)) : ""}</dl>${seat.many ? `<p>${t("house.mapMany")}</p>` : ""}<p>${t("house.mapNote")}</p>`
    : `<p>${t("house.mapNone")}</p>${seat.old ? `<dl>${row("house.mapOld", named(seat.old.ja, seat.old.ro))}</dl>` : ""}`;
  const title = `<h2><span lang="ja">${esc(house.ja)}</span><small lang="ja">${esc(house.reading)}</small></h2>`;
  openPanel("house-map", title, `${drawing}<div class="hm-text">${facts}<p class="info-credit">${t("house.mapCredit")}</p></div>`);
}
