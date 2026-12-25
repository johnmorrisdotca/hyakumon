// A house's home area on a map of Japan: the prefecture lit and a pin at the seat town. The map's data (chizu's prefectures, kuni's towns) is fetched when a plaque asks for it.
import { esc, ruby } from "./core.js";
import { lang, t, type MessageKey } from "./i18n/index.js";
import { openPanel } from "./panel.js";

import type { JapanMap, ReadableName } from "./data/schema.js";

let data: Promise<JapanMap> | null = null;
const load = () => (data ??= import("./data/japan-map.js").then((module) => module.default));

/** A name in Japanese and, in the other languages, in romaji beside it. */
const named = ({ ja, reading, en, ro = en }: ReadableName) => `<b lang="ja">${ruby(ja, reading)}</b>${lang() === "ja" || !ro ? "" : ` ${esc(ro)}`}`;

export async function openHouseMap(house: ReadableName | undefined) {
  if (!house) return;
  const map = await load();
  const seat = map.houses[house.ja];
  if (!seat) return;
  const prefecture = seat.pref ? map.prefectures[seat.pref] : null;
  const plainName = (ja: string, ro: string) => (lang() === "ja" ? ja : `${ro} ${ja}`);
  const label = prefecture && seat.pref ? t("house.mapLabel", { prefecture: plainName(prefecture.ja, prefecture.en), town: plainName(seat.town.ja, seat.town.en) }) : t("house.mapLabelNone");
  const drawing =
    `<svg class="hm-map" viewBox="${map.viewBox}" role="img" aria-label="${esc(label)}">` +
    Object.entries(map.prefectures).map(([code, p]) => `<path d="${p.d}"${code === seat.pref ? ' class="lit"' : ""}/>`).join("") +
    (prefecture && seat.pref ? `<circle class="hm-halo" cx="${seat.x}" cy="${seat.y}" r="24"/><circle class="hm-pin" cx="${seat.x}" cy="${seat.y}" r="9"/>` : "") +
    `</svg>`;
  const row = (key: string, value: string) => `<div><dt>${t(key as MessageKey)}</dt><dd>${value}</dd></div>`;
  const facts = prefecture && seat.pref
    ? `<dl>${row("house.mapHome", named(prefecture))}${row("house.mapSeat", named(seat.town))}${seat.old ? row("house.mapOld", named(seat.old)) : ""}</dl>${seat.many ? `<p>${t("house.mapMany")}</p>` : ""}<p>${t("house.mapNote")}</p>`
    : `<p>${t("house.mapNone")}</p>${seat.old ? `<dl>${row("house.mapOld", named(seat.old))}</dl>` : ""}`;
  const title = `<h2><span lang="ja">${ruby(house.ja, house.reading)}</span></h2>`;
  openPanel("house-map", title, `${drawing}<div class="hm-text">${facts}<p class="info-credit">${t("house.mapCredit")}</p></div>`);
}
