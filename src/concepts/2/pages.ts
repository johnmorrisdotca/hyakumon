// Two pages set like museum wall text: the credits and the Other works collection index.
// The source facts in the credits are copied from the package's own NOTICE.md; nothing is added to them.
import { esc, pad, ruby } from "./core.js";
import { BOOKS } from "./names.js";
import { siteHeader } from "./header.js";
import { lang, onLang, t, type MessageKey } from "./i18n/index.js";
import works from "./works.js";

import type { Work } from "./data/schema.js";

const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
/** A Japanese name, with its romanization after it for a reader of any other language. */
const named = (ja: string, roman: string, reading?: string) => `<span lang="ja">${ruby(ja, reading)}</span>${lang() === "ja" ? "" : ` (${roman})`}`;

const credits = () => `<article class="wall-text">
  <header><h2 id="page-title">${t("page.credits")}</h2></header>
  <section>
    <h3>${t("credits.site")}</h3>
    <p class="lead">${t("credits.concept")}</p>
  </section>
  <section>
    <h3>${t("credits.crests")}</h3>
    <p>${t("credits.crestsText", { package: "<code>@johnmorrisdotca/kamon-crests</code>" })}</p>
    <p class="links">${link("https://www.npmjs.com/package/@johnmorrisdotca/kamon-crests", "npm")} ${link("https://github.com/johnmorrisdotca/kamon-crests", "GitHub")} ${link("https://johnmorrisdotca.github.io/kamon-crests/", t("credits.demo"))}</p>
  </section>
  <section>
    <h3>${t("credits.packages")}</h3>
    <ul class="packages">
      <li><b><code>@johnmorrisdotca/kamon-crests</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/kamon-crests", "npm")} ${link("https://github.com/johnmorrisdotca/kamon-crests", "GitHub")}<br>${t("credits.usedCrests")}</li>
      <li><b><code>@johnmorrisdotca/kazoku-ui</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/kazoku-ui", "npm")} ${link("https://github.com/johnmorrisdotca/kazoku-ui", "GitHub")}<br>${t("credits.usedKazoku")}</li>
      <li><b><code>@johnmorrisdotca/hata</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/hata", "npm")} ${link("https://github.com/johnmorrisdotca/hata", "GitHub")}<br>${t("credits.usedHata")}</li>
      <li><b><code>@johnmorrisdotca/koyomi-calendars</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/koyomi-calendars", "npm")} ${link("https://github.com/johnmorrisdotca/koyomi-calendars", "GitHub")}<br>${t("credits.usedKoyomi")}</li>
      <li><b><code>@johnmorrisdotca/jisho</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/jisho", "npm")} ${link("https://github.com/johnmorrisdotca/jisho", "GitHub")}<br>${t("credits.usedJisho")}</li>
      <li><b><code>@johnmorrisdotca/chizu</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/chizu", "npm")} ${link("https://github.com/johnmorrisdotca/chizu", "GitHub")}<br>${t("credits.usedChizu")}</li>
      <li><b><code>@johnmorrisdotca/kuni</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/kuni", "npm")} ${link("https://github.com/johnmorrisdotca/kuni", "GitHub")}<br>${t("credits.usedKuni")}</li>
      <li><b><code>@johnmorrisdotca/hoshi-stars</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/hoshi-stars", "npm")} ${link("https://github.com/johnmorrisdotca/hoshi-stars", "GitHub")}<br>${t("credits.usedHoshi")}</li>
      <li><b><code>@johnmorrisdotca/wakusei-planets</code></b> ${link("https://www.npmjs.com/package/@johnmorrisdotca/wakusei-planets", "npm")} ${link("https://github.com/johnmorrisdotca/wakusei-planets", "GitHub")}<br>${t("credits.usedWakusei")}</li>
    </ul>
  </section>
  <section>
    <h3>${t("credits.book")}</h3>
    ${BOOKS.map((book) => `<p class="lead" lang="ja">${ruby(book.title, book.titleReading)}</p>
    <dl>
      <div><dt>${t("credits.bookTitle")}</dt><dd>${named(book.title, `<i>${book.romanTitle}</i>`, book.titleReading)}</dd></div>
      <div><dt>${t("credits.editor")}</dt><dd>${named(book.editor, book.romanEditor, book.editorReading)}</dd></div>
      <div><dt>${t("credits.publisher")}</dt><dd>${t("credits.publisherText", { press: named(book.press, book.romanPress), year: lang() === "ja" ? book.yearJa : book.year })}</dd></div>
      <div><dt>${t("credits.held")}</dt><dd>${t("credits.heldText")}, ${link(`https://dl.ndl.go.jp/pid/${book.pid}`, `info:ndljp/pid/${book.pid}`)}, ${t("credits.callNumber")} <span lang="ja">${book.callNumber}</span></dd></div>
      <div><dt>${t("credits.rights")}</dt><dd>${t("credits.rightsText", { year: book.year })}</dd></div>
    </dl>`).join("\n    ")}
    <p>${t("credits.noScan")}</p>
  </section>
  <section>
    <h3>${t("credits.type")}</h3>
    <p>${t("credits.typeText")}</p>
  </section>
</article>`;

let number = 0;
const exhibit = (w: Work) => {
  const gloss = w.localized ? t(`works.${w.name}.gloss` as MessageKey) : lang() === "ja" ? "" : w.word?.en;
  return `<li class="exhibit">
  <b>W–${pad(++number, 2)}</b>
  <h4>${esc(w.title ?? w.name)}</h4>
  ${w.word ? `<p class="word"><span lang="ja">${ruby(w.word.ja, w.word.reading)}</span>${gloss ? `<span>${esc(gloss)}</span>` : ""}</p>` : ""}
  ${w.localized ? `<p class="about">${esc(t(`works.${w.name}.summary` as MessageKey))}</p>` : w.description ? `<p class="about" lang="en">${esc(w.description)}</p>` : ""}
  <p class="links">${w.site ? link(w.site, t("works.site")) : ""}${w.demo && w.demo !== w.site ? link(w.demo, t("works.demo")) : ""}${w.npm ? link(w.npm, "npm") : ""}${w.github ? link(w.github, "GitHub") : ""}</p>
</li>`;
};
const collection = () => {
  number = 0;
  const total = works.reduce((sum, g) => sum + g.works.length, 0);
  return `<article class="wall-text collection">
  <header><h2 id="page-title">${t("page.works")}</h2><small>${t("works.count", { n: total })}</small></header>
  ${works.map((g, i) => `<section><h3><i>${i + 1}</i><span class="nm">${esc(t(`works.group.${g.id}` as MessageKey))}</span><small>${g.works.length}</small></h3><ul>${g.works.map(exhibit).join("")}</ul></section>`).join("")}
</article>`;
};

export function mountPages(dialog: HTMLDialogElement) {
  let shown: "works" | "credits" | null = null;
  const build = () => {
    dialog.innerHTML = `<header class="site-header">${siteHeader()}</header><div class="page-sheet"><button type="button" class="page-close" aria-label="${t("chrome.close")}" title="${t("chrome.close")}">×</button>${shown === "works" ? collection() : credits()}</div>`;
  };
  dialog.addEventListener("click", (event) => (event.target === dialog || (event.target instanceof Element && event.target.closest(".page-close, [data-signin]"))) && dialog.close());
  dialog.addEventListener("click", (event) => event.target instanceof Element && event.target.closest("[data-signin]") && document.getElementById("open-signin")?.click());
  onLang(() => shown && dialog.open && build());
  return {
    open(name: "works" | "credits") {
      shown = name;
      build();
      if (!dialog.open) dialog.showModal();
      dialog.querySelector(".page-sheet")!.scrollTop = 0;
    },
  };
}
