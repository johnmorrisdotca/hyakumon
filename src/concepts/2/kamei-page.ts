import { esc, fillMarks, loadCatalogue, mark, ruby } from "./core.js";
import { surnames } from "./data/surnames.js";
import { mountPageSignIn, siteHeader } from "./header.js";
import { localPath, splitPath, t } from "./i18n/index.js";
import { kameiAt, kameiPath, type Surname } from "./kamei.js";
import { crestPath } from "./names.js";
import { mountLanguage } from "./picker.js";

const { path } = splitPath(decodeURIComponent(location.pathname));
const name = kameiAt(path);
const hall = localPath("/kamei");
const title = t("kamei.title");
const header = document.createElement("header");
header.className = "site-header";
header.innerHTML = siteHeader();
const root = document.createElement("main");
root.className = "kamei";
const languageDialog = document.querySelector<HTMLDialogElement>("#langs")!;
document.body.replaceChildren(header, root, languageDialog);
document.documentElement.classList.add("has-kamei");
mountPageSignIn();
mountLanguage(languageDialog);

const label = (entry: Surname) => `<span class="kamei-no">${entry.no}</span>
  <span lang="ja">${ruby(entry.ja, entry.reading)}</span>
  <span lang="ja-Latn">${esc(entry.romaji)}</span>`;
const frame = (id?: string) => id
  ? `<span class="kamei-frame">${mark(id)}</span>`
  : `<span class="kamei-frame"></span><span class="kamei-coming">${t("building.coming")}</span>`;

if (name) {
  const canonical = localPath(kameiPath(name));
  if (location.pathname !== canonical) history.replaceState(history.state, "", canonical + location.search + location.hash);
  document.title = `${name.ja} ${name.romaji} · ${title} · Hyakumon`;
  root.innerHTML = `<a class="header-back" href="${hall}">${title}</a>
    <h1>${label(name)}</h1>`;
  if (name.crests.length) {
    const cat = loadCatalogue();
    const links = name.crests.map((id) => {
      const crest = cat.name(id);
      return `<a href="${localPath(crestPath(id))}">${frame(id)}
        <span lang="ja">${ruby(crest.ja, crest.reading)}</span>
        ${crest.desc ? `<span>${esc(crest.desc)}</span>` : ""}</a>`;
    }).join("");
    root.insertAdjacentHTML("beforeend", `<h2>${t("kamei.crests")}</h2><div class="kamei-grid">${links}</div>`);
  } else {
    root.insertAdjacentHTML("beforeend", `<div class="kamei-blank">${frame()}</div>`);
  }
} else {
  document.title = `${title} · Hyakumon`;
  root.innerHTML = /^\/kamei\/?$/.test(path)
    ? `<h1>${title}</h1><p>${t("kamei.intro")}</p>
      <div class="kamei-grid">${surnames.map((entry) => `<a href="${localPath(kameiPath(entry))}">
        ${frame(entry.crests[0])}${label(entry)}</a>`).join("")}</div>`
    : `<h1>${t("kamei.missing")}</h1><a class="header-back" href="${hall}">${title}</a>`;
}
fillMarks(root);
document.documentElement.classList.remove("pending");
