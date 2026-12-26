// The one header of the pages that are not the gallery room (Museum plan, Today, Works): the home mark, then the links of the gallery's top bar.
import { localPath, t } from "./i18n/index.js";
import { languageButton } from "./picker.js";
import { readBook } from "./store.js";

const icon = (paths: string) => `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">${paths}</svg>`;
const LINKS = [
  ["book", "/book", "chrome.myBook", `<path d="M5.5 2.5h9v15l-4.5-3.6-4.5 3.6z"/>`],
  ["directory", "/directory", "chrome.directory", `<path d="M3 4.5h14M3 10h14M3 15.5h14"/>`],
  ["plan", "/building", "building.title", `<path d="M3 3h14v14H3zM3 9h14M9 3v6m2 0v8"/>`],
  ["today", "/today", "today.page", `<path d="M3.5 4.5h13v12h-13zM3.5 8h13M7 2.5v4M13 2.5v4"/>`],
] as const;

export function siteHeader(current = "", extra = "") {
  return `<a class="brand" href="${localPath("/")}"><span lang="ja">百紋</span><span class="visually-hidden">${t("chrome.toEntrance")}</span></a>${extra}<span class="spacer"></span>${LINKS.map(
    ([name, path, label, paths]) => `<a class="tool" href="${localPath(path)}"${name === current ? ' aria-current="page"' : ""}>${icon(paths)}<span class="lbl">${t(label)}</span>${name === "book" ? `<i>${readBook().length || ""}</i>` : ""}</a>`,
  ).join("")}<button type="button" class="tool" data-signin>${icon(`<circle cx="10" cy="7" r="3.2"/><path d="M3.5 17c.8-3.4 3.3-5 6.5-5s5.7 1.6 6.5 5"/>`)}<span class="lbl">${t("chrome.signIn")}</span></button>${languageButton("tool")}`;
}

/** Makes the header's Sign in button open the same note as the gallery's, on a page that has no gallery. */
export function mountPageSignIn() {
  let dialog = document.querySelector<HTMLDialogElement>("#signin");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "signin";
    document.body.append(dialog);
  }
  const opener = document.createElement("button");
  const mounted = import("./core.js").then(({ mountSignIn }) => mountSignIn(opener, dialog));
  document.addEventListener("click", (event) => event.target instanceof Element && event.target.closest("[data-signin]") && mounted.then(() => opener.click()));
}
