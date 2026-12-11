// Calendar pages from @johnmorrisdotca/koyomi-calendars: one design (the tear-off page with the red sun), fetched the first time a page is wanted.
import { lang, t } from "./i18n/index.js";

const SUN = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/koyomi-calendars@0.4.1/dist/themes/sun.js";
let design: Promise<typeof import("https://cdn.jsdelivr.net/npm/@johnmorrisdotca/koyomi-calendars@0.4.1/dist/themes/sun.js").calendarIcon | null> | undefined;
const load = () => (design ??= import(/* @vite-ignore */ SUN).then((module) => module.calendarIcon).catch(() => null));

/** The language as Intl knows it. */
export const locale = () => (lang() === "pseudo" ? "en" : lang());
/** A date written out in the visitor's language. */
export const longDate = (date: Date) => new Intl.DateTimeFormat(locale(), { dateStyle: "full" }).format(date);

/** The page for one day as an SVG string, or "" when the package could not be fetched. The Japanese page adds the six-day cycle, the old calendar date and any holiday. */
export async function dayPage(date: Date, size: number) {
  const icon = await load();
  return icon ? icon({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), size, locale: locale(), japanese: lang() === "ja" }) : "";
}

/** Fills each `[data-kept]` in `root` (an ISO time) with the page of the day it was kept. */
export async function fillKeptDays(root: ParentNode, size = 48) {
  for (const node of root.querySelectorAll<HTMLElement>("[data-kept]")) {
    const date = new Date(node.dataset.kept ?? "");
    if (Number.isNaN(date.getTime())) continue;
    const svg = await dayPage(date, size);
    if (!svg || !node.isConnected) continue;
    node.innerHTML = svg;
    node.querySelector("title")?.remove();
    node.firstElementChild?.setAttribute("aria-hidden", "true");
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", t("book.keptOn", { date: longDate(date) }));
    node.title = node.getAttribute("aria-label") ?? "";
  }
}
