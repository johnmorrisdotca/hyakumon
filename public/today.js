// The crest of the day: one crest picked by the date, the same for everyone, beside that day's calendar page. /today changes at midnight, where the
// visitor is; /today/2026-12-22 stays on its day.
import { esc, fillMarks, loadCatalogue, mark, ruby } from "./core.js";
import { dayPage, longDate } from "./calendar.js";
import { addDays, DAYS_AHEAD, dayKey, FIRST_DAY, parseDay, pickFor, roundFor } from "./day.js";
import { lang, linkLanguage, onLang, t, translatePage } from "./i18n/index.js";
import { crestPath } from "./names.js";
import { mountPageSignIn, siteHeader } from "./header.js";
import { mountLanguage } from "./picker.js";
const cat = loadCatalogue();
const ids = Object.keys(cat.crests).sort((a, b) => cat.no(a) - cat.no(b));
const page = document.querySelector(".today-page");
const date = document.querySelector(".today-calendar time");
const crest = document.createElement("a");
crest.className = "today-crest";
document.querySelector(".today-exhibit").append(crest);
const header = document.querySelector(".site-header");
mountPageSignIn();
mountLanguage(document.querySelector("#langs"));
const named = /^\/today\/([^/]+)\/?$/.exec(location.pathname)?.[1];
const asked = named === undefined ? null : parseDay(named, new Date());
if (named !== undefined && !asked)
    location.replace(`/today${location.search}`);
const days = document.querySelector(".today-days");
let shown;
async function render() {
    shown = new Date();
    const now = asked ?? shown;
    const upTo = roundFor(now);
    const turn = ids.filter((each) => cat.no(each) <= upTo);
    const id = turn[pickFor(now, turn.length)];
    if (!id)
        return;
    const name = cat.name(id);
    const language = linkLanguage ? `?lang=${lang()}` : "";
    header.innerHTML = siteHeader("today");
    crest.href = crestPath(id) + language;
    crest.innerHTML = `${mark(id)}<span class="today-ja" lang="ja">${ruby(name.ja, name.reading)}</span>${name.desc ? `<span class="today-desc">${esc(name.desc)}</span>` : ""}`;
    fillMarks(crest);
    date.textContent = longDate(now);
    date.dateTime = dayKey(now);
    if (asked) {
        document.querySelector(".today h1").textContent = longDate(now);
        document.title = `${longDate(now)} · Hyakumon`;
    }
    const link = (day, text) => `<a href="/today/${dayKey(day)}${language}">${text}</a>`;
    days.innerHTML = [
        dayKey(now) > FIRST_DAY ? link(addDays(now, -1), t("today.previous")) : "",
        asked ? `<a href="/today${language}">${t("today.page")}</a>` : link(now, t("today.link")),
        dayKey(now) < dayKey(addDays(shown, DAYS_AHEAD)) ? link(addDays(now, 1), t("today.next")) : "",
    ].join("");
    const at = shown;
    const svg = await dayPage(now, 240);
    if (shown === at && svg)
        page.innerHTML = svg;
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
