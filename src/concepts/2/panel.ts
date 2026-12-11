// One dialog for the small panels that open over a view (a house's map, a crest name's kanji, the sky behind a crest).
import { esc } from "./core.js";
import { t } from "./i18n/index.js";

let dialog: HTMLDialogElement | null = null;

/** Opens the panel with `body` under a header of the given title (HTML), `kind` being its class. Returns the dialog. */
export function openPanel(kind: string, title: string, body: string) {
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "info";
    document.body.append(dialog);
    dialog.addEventListener("click", (event) => (event.target === dialog || (event.target instanceof Element && event.target.closest(".info-close"))) && dialog?.close());
  }
  dialog.className = `info ${kind}`;
  dialog.innerHTML = `<header class="info-head">${title}<button type="button" class="info-close" aria-label="${esc(t("chrome.close"))}" title="${esc(t("chrome.close"))}">×</button></header><div class="info-body">${body}</div>`;
  if (!dialog.open) dialog.showModal();
  return dialog;
}
