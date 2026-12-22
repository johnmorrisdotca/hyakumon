// The language chooser: a tiny control that shows the language now chosen, and a small panel that lists each language in its own name.
// Any element with [data-lang-button] is such a control. The panel is a dialog, so Esc and a click outside close it.
import { esc, ruby } from "./core.js";
import { languages, lang, onLang, setLang, shortName, t } from "./i18n/index.js";
const FLAGS = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/hata@1.33.0/dist/element-define.js";
const GLOBE = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="M2.8 10h14.4M10 2.8c2.4 2.2 3.4 4.6 3.4 7.2s-1 5-3.4 7.2c-2.4-2.2-3.4-4.6-3.4-7.2s1-5 3.4-7.2z"/></svg>`;
const controlName = () => `${shortName()} · ${t("lang.title")}`;
/** The inside of a control: a small globe and the current language's short name. */
export const languageButton = (cls = "") => `<button type="button" class="lang-btn ${cls}" data-lang-button aria-label="${esc(controlName())}" title="${esc(t("lang.title"))}">${GLOBE}<span>${shortName()}</span></button>`;
export function mountLanguage(dialog) {
    const build = () => {
        dialog.innerHTML = `<div class="langs">
      <header><h2>${t("lang.title")}</h2><button type="button" class="langs-close" aria-label="${t("chrome.close")}" title="${t("chrome.close")}">×</button></header>
      <div class="langs-grid" role="radiogroup" aria-label="${t("lang.title")}">${languages()
            .map((l) => `<button type="button" role="radio" lang="${l.code}" data-code="${l.code}" aria-checked="${l.code === lang()}" aria-label="${esc(l.name)}"><hata-flag code="${l.flag}" shape="4:3" loading="eager" aria-hidden="true"></hata-flag><span>${ruby(l.name, lang() === "en" ? l.reading : null)}</span></button>`)
            .join("")}</div>
    </div>`;
    };
    const flagsReady = () => import(FLAGS)
        .then(() => Promise.all([...dialog.querySelectorAll("hata-flag")].map((flag) => flag.ready)))
        .catch(() => { });
    const refresh = () => {
        const short = shortName();
        const name = controlName();
        for (const node of document.querySelectorAll("[data-lang-button]")) {
            node.setAttribute("aria-label", name);
            node.title = t("lang.title");
            const label = node.querySelector("span");
            if (label)
                label.textContent = short;
        }
    };
    document.addEventListener("click", async (event) => {
        if (!(event.target instanceof Element) || !event.target.closest("[data-lang-button]") || dialog.open)
            return;
        await Promise.race([flagsReady(), new Promise((done) => setTimeout(done, 3000))]);
        if (dialog.open)
            return;
        dialog.showModal();
        dialog.querySelector("[aria-checked=true]")?.focus();
    });
    dialog.addEventListener("click", async (event) => {
        if (!(event.target instanceof Element))
            return;
        if (event.target === dialog || event.target.closest(".langs-close"))
            return dialog.close();
        const choice = event.target.closest("[data-code]");
        if (!choice)
            return;
        dialog.close();
        await setLang(choice.dataset.code, { remember: true });
    });
    onLang(() => {
        refresh();
        build();
    });
    refresh();
    build();
    flagsReady();
    return { refresh };
}
