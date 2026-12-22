// My book, on its own address: the crests a visitor has kept, open at one chapter. Each entry goes to its wall, its poster or a link to share.
import { INKS, PAPERS, SHARE_ICON, book, complexity, createSettings, esc, fillMarks, loadCatalogue, mark, pad, ruby, shareCrest } from "./core.js";
import { fillKeptDays } from "./calendar.js";
import { mountPageSignIn, siteHeader } from "./header.js";
import { lang, linkLanguage, onLang, t, translatePage } from "./i18n/index.js";
import { mountFocus } from "./focus.js";
import { mountLanguage } from "./picker.js";
import { mountPoster } from "./poster.js";

const cat = loadCatalogue();
const settings = createSettings();
const node = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const xposter = node("xposter"), focusLayer = node("focus"), photo = node<HTMLDialogElement>("photo"), toast = node("toast"), languageDialog = node<HTMLDialogElement>("langs"), signInDialog = node("signin");

const header = document.createElement("header");
header.className = "site-header";
const root = document.createElement("main");
root.className = "book-page";
document.body.replaceChildren(header, root, xposter, focusLayer, photo, toast, languageDialog, signInDialog);
document.documentElement.classList.add("has-book");
const chosen = settings.get();
document.documentElement.style.setProperty("--ink", INKS[chosen.ink]?.color ?? INKS[0]!.color);
document.documentElement.style.setProperty("--paper", PAPERS[chosen.paper]?.color ?? PAPERS[0]!.color);
mountPageSignIn();
mountLanguage(languageDialog);

let toastTimer = 0;
async function share(id: string) {
  if ((await shareCrest(cat, id)) !== "copied") return;
  toast.innerHTML = t("share.copied");
  toast.hidden = false;
  try {
    if (toast.matches(":popover-open")) toast.hidePopover();
    toast.showPopover?.();
  } catch {
    /* no popover here: the toast is plain */
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    try {
      toast.hidePopover?.();
    } catch {
      /* already hidden */
    }
    toast.hidden = true;
  }, 2200);
}

const wall = (id: string) => location.assign(`/gallery/${cat.familyOf[id]}/${id}${linkLanguage ? `?lang=${lang()}` : ""}`);
const focus = mountFocus(focusLayer, { cat, settings, onShare: share });
const everyCrest = cat.families.flatMap((f) => f.crests);
const focusOn = (id: string | null) => id && focus.open(everyCrest, everyCrest.indexOf(id), "sun");
const poster = mountPoster(xposter, photo, { cat, settings, onWall: wall, onFocus: focusOn, onShare: share });
addEventListener("keydown", (event) => {
  if (!poster.isOpen() || event.metaKey || event.ctrlKey || event.altKey || document.querySelector("dialog[open]") || (event.target instanceof Element && event.target.closest("input, textarea"))) return;
  if (event.key === "Escape") poster.close();
  else if (event.key === "." || event.key.toLowerCase() === "z") focusOn(poster.current());
});

let bookChapter: string | null = null;
function renderBook() {
  const kept = book.list().filter((e) => cat.crests[e.id]);
  const by = (chapterId: string) => kept.filter((e) => cat.family[cat.familyOf[e.id]!]!.chapter === chapterId);
  if (!bookChapter || (!by(bookChapter).length && kept.length)) bookChapter = cat.chapters.find((c) => by(c.id).length)?.id ?? cat.chapters[0]!.id;
  const chapter = cat.chapter[bookChapter]!;
  const mine = by(bookChapter);
  const families = chapter.families.filter((f) => mine.some((e) => cat.familyOf[e.id] === f.id));
  const page = !kept.length
    ? `<div class="book-empty"><p class="blank">${t("book.blank")}</p><p>${t("book.empty")}</p></div>`
    : !mine.length
      ? `<div class="book-empty quiet"><p>${t("book.nothing")}</p></div>`
      : families
          .map(
            (f) =>
              `<section><h4><i>${pad(f.no)}</i><span lang="ja">${ruby(f.ja, f.reading)}</span>${cat.familyDesc(f) ? `<span>${esc(cat.familyDesc(f))}</span>` : ""}</h4>` +
              mine
                .filter((e) => cat.familyOf[e.id] === f.id)
                .map((e) => {
                  const n = cat.name(e.id);
                  return `<div class="entry row" role="button" tabindex="0" data-go="${e.id}">${mark(e.id)}<span class="row-ja" lang="ja">${ruby(n.ja, n.reading)}</span><span class="row-en">${esc(n.desc)}${complexity(cat, e.id, { bar: false })}</span><span class="entry-tools"><span class="entry-day" data-kept="${esc(e.at ?? "")}"></span><button type="button" class="entry-poster" data-poster="${e.id}" aria-label="${t("book.poster")}" title="${t("strip.poster")}"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="2.5" width="13" height="15"/><circle cx="11.5" cy="9" r="3.2"/><path d="M5.5 14.5h6"/></svg></button><button type="button" class="entry-poster" data-share="${e.id}" aria-label="${t("share.label")}" title="${t("strip.share")}">${SHARE_ICON}</button></span></div>`;
                })
                .join("") +
              `</section>`,
          )
          .join("");
  header.innerHTML = siteHeader("book");
  root.innerHTML = `<div class="book">
    <div class="page left">
      <header><h1>${t("book.title")}</h1><p>${t("book.mine")}</p><small>${t("book.count", { n: kept.length })}</small></header>
      <nav aria-label="${t("book.chapters")}">${cat.chapters.map((c) => `<button type="button" data-chapter="${c.id}" aria-pressed="${c.id === bookChapter}"><b>${c.no}</b><span class="nm">${esc(cat.chapterName(c))}</span><i>${by(c.id).length || "·"}</i></button>`).join("")}</nav>
      <footer>${t("book.saved")}</footer>
    </div>
    <div class="page right">
      <header><h3><b>${chapter.no}</b><span class="nm">${esc(cat.chapterName(chapter))}</span></h3></header>
      <div class="entries">${page}</div>
    </div>
  </div>`;
  document.title = `${t("chrome.myBook")} · Hyakumon`;
  fillMarks(root);
  fillKeptDays(root);
}
root.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const chapter = event.target.closest<HTMLButtonElement>("[data-chapter]");
  if (chapter?.dataset.chapter) {
    bookChapter = chapter.dataset.chapter;
    renderBook();
    return root.querySelector<HTMLButtonElement>(`[data-chapter="${bookChapter}"]`)?.focus();
  }
  const asShare = event.target.closest<HTMLButtonElement>("[data-share]");
  if (asShare?.dataset.share) return share(asShare.dataset.share);
  const asPoster = event.target.closest<HTMLButtonElement>("[data-poster]");
  if (asPoster?.dataset.poster) return poster.open(asPoster.dataset.poster, { label: "book.backToBook" });
  const entry = event.target.closest<HTMLElement>("[data-go]");
  if (entry?.dataset.go) wall(entry.dataset.go);
});
root.addEventListener("keydown", (event) => event.key === "Enter" && event.target instanceof HTMLElement && event.target.matches("[data-go]") && event.target.click());
book.on(renderBook);

translatePage(document);
renderBook();
onLang(() => {
  translatePage(document);
  renderBook();
});
document.documentElement.classList.remove("pending");
