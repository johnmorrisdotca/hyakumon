// The crest of the day: one crest picked by the date, the same for everyone, beside today's calendar page. It changes at midnight, where the visitor is.
import { esc, fillMarks, loadCatalogue, mark, pad, ruby } from "./core.js";
import { dayPage, longDate } from "./calendar.js";
import { lang, linkLanguage, onLang, translatePage } from "./i18n/index.js";
import { crestPath } from "./names.js";
import { languageButton, mountLanguage } from "./picker.js";

const DAY = 86400000;
/** The index of the day's crest among `count`: a step co-prime with the count, so every crest comes round once before any repeats. */
export const pickFor = (date: Date, count: number) => {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  return (((days * 7919 + 13) % count) + count) % count;
};

const cat = loadCatalogue();
const ids = Object.keys(cat.crests).sort((a, b) => cat.no(a) - cat.no(b));
const page = document.querySelector(".today-page")!;
const date = document.querySelector<HTMLTimeElement>(".today-calendar time")!;
const crest = document.createElement("a");
crest.className = "today-crest";
document.querySelector(".today-exhibit")!.append(crest);
const home = document.querySelector<HTMLAnchorElement>("#today-home")!;
const directory = document.querySelector<HTMLAnchorElement>("#today-directory")!;
document.getElementById("today-language")!.innerHTML = languageButton("tool");
mountLanguage(document.querySelector<HTMLDialogElement>("#langs")!);

let shown: Date;
async function render() {
  const now = new Date();
  shown = now;
  const id = ids[pickFor(now, ids.length)];
  if (!id) return;
  const name = cat.name(id);
  const language = linkLanguage ? `?lang=${lang()}` : "";
  home.href = `/${language}`;
  directory.href = `/directory${language}`;
  crest.href = crestPath(id) + language;
  crest.innerHTML = `${mark(id)}<span class="today-ja" lang="ja">${ruby(name.ja, name.reading)}</span>${name.desc ? `<span class="today-desc">${esc(name.desc)}</span>` : ""}`;
  fillMarks(crest);
  date.textContent = longDate(now);
  date.dateTime = `${now.getFullYear()}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`;
  const svg = await dayPage(now, 240);
  if (shown === now && svg) page.innerHTML = svg;
}

translatePage();
render();
onLang(() => {
  translatePage();
  render();
});

// A single timer to the next midnight, and a look when the page comes back to the front.
function again() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  setTimeout(() => {
    render();
    again();
  }, next.getTime() - now.getTime() + 1000);
}
again();
document.addEventListener("visibilitychange", () => !document.hidden && new Date().toDateString() !== shown.toDateString() && render());
