// The crest of the day: one crest picked by the date, the same for everyone, beside today's calendar page. It changes at midnight, where the visitor is.
import { esc, fillMarks, mark } from "./core.js";
import { dayPage, longDate } from "./calendar.js";
import { onLang, t } from "./i18n/index.js";

const DAY = 86400000;
/** The index of the day's crest among `count`: a step co-prime with the count, so every crest comes round once before any repeats. */
export const pickFor = (date, count) => {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  return (((days * 7919 + 13) % count) + count) % count;
};

export function mountToday(host, cat, onOpen) {
  const ids = Object.keys(cat.crests).sort((a, b) => cat.no(a) - cat.no(b));
  const card = document.createElement("button");
  card.type = "button";
  card.className = "today";
  host.append(card);
  let shownDay = "";
  async function render() {
    const now = new Date();
    shownDay = now.toDateString();
    const id = ids[pickFor(now, ids.length)];
    const n = cat.name(id);
    card.dataset.crest = id;
    card.setAttribute("aria-label", t("today.label", { date: longDate(now) }));
    card.innerHTML = `<span class="today-page"></span><span class="today-crest">${mark(id)}<b>${t("today.title")}</b><span class="today-ja" lang="ja">${esc(n.ja)}</span>${n.desc ? `<span class="today-desc">${esc(n.desc)}</span>` : ""}</span>`;
    fillMarks(card);
    const svg = await dayPage(now, 156);
    const page = card.querySelector(".today-page");
    if (svg && page) page.innerHTML = svg.replace(/ role="img"/, ' aria-hidden="true"');
  }
  card.addEventListener("click", () => onOpen(card.dataset.crest));
  render();
  onLang(render);
  // a single timer to the next midnight, and a look when the page comes back to the front
  const toMidnight = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 1000;
  };
  const again = () => setTimeout(() => (render(), again()), toMidnight());
  again();
  document.addEventListener("visibilitychange", () => !document.hidden && new Date().toDateString() !== shownDay && render());
}
