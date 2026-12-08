import building from "./building.js";
import catalogue from "./catalogue.js";
import { BAY_HOUSES, GOLDEN, HOUSES, TOWER } from "./halls.js";
import { museumPlan } from "./plan.js";
import { describe, lang, linkLanguage, number, numeral, onLang, t } from "./i18n/index.js";
import { languageButton, mountLanguage } from "./picker.js";

const params = new URLSearchParams(location.search);
const exhibits = museumPlan(catalogue, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
const byId = new Map(exhibits.map((room) => [room.key, room]));
const families = new Map(catalogue.families.map((family) => [family.id, family]));
const hung = new Set(exhibits.flatMap((room) => room.crests));
const owned = Object.keys(catalogue.crests);
const variants = owned.filter((id) => catalogue.crests[id][7] === "variant").length;
const here = building.floors.flatMap((floor) => floor.rooms).find((room) => room.id === params.get("room"));
const hereFloor = building.floors.find((floor) => floor.rooms.includes(here));
const crest = params.get("crest");
const modelView = params.get("view") === "3d";
let level = building.floors.find((floor) => floor.level === Number(params.get("floor")))?.level ?? hereFloor?.level ?? (modelView ? 0 : 1);
let selected = hereFloor?.level === level ? here.id : null;
let model, modelAvailable;
const canvas = modelView ? document.createElement("canvas") : null;

const root = document.createElement("main");
root.className = "building-page";
const languageDialog = document.getElementById("langs");
document.body.replaceChildren(root, languageDialog);
document.documentElement.classList.add("has-building");
const sheet = document.createElement("link");
sheet.rel = "stylesheet";
sheet.href = "/building.css";
sheet.addEventListener("load", () => document.documentElement.classList.remove("pending"), { once: true });
document.head.append(sheet);

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const poly = (ring) => ring.map((p) => p.join(",")).join(" ");
const outline = (floor) => floor.outline.map((ring) => `M${poly(ring)}Z`).join(" ");
const wide = (floor) => {
  const all = floor.outline.flat();
  const x = all.map((p) => p[0]), y = all.map((p) => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};
const translatedPath = (path) => path + (linkLanguage ? `?lang=${lang()}` : "");
function buildingAddress(view) {
  const query = new URLSearchParams();
  if (view) query.set("view", "3d");
  if (level && (modelView || selected || new URLSearchParams(location.search).has("floor"))) query.set("floor", level);
  if (selected) query.set("room", selected);
  if (selected && selected === here?.id && crest) query.set("crest", crest);
  if (linkLanguage) query.set("lang", lang());
  return `/building${query.size ? `?${query}` : ""}`;
}
const roomCode = (r) => {
  if (r.kind === "gallery") return `${String(r.number).padStart(3, "0")}${r.part > 1 ? `·${r.part}` : ""}`;
  if (r.kind === "tower") return `${r.number}F`;
  if (r.kind === "samurai" || r.kind === "pavilion") return r.number;
  return "";
};

function roomLabel(r) {
  if (r.kind === "gallery") return describe("families", r.family, families.get(r.family));
  if (r.kind === "tower") return t("room.tower", { floor: r.number });
  if (r.kind === "samurai") return t("room.samurai", { n: r.number, total: BAY_HOUSES.length });
  if (r.kind === "hall") return t("room.golden");
  if (r.kind === "pavilion") return t("room.goldenInside", { n: numeral(r.number) });
  if (r.kind === "book") return t("finder.book");
  return t(`building.${r.kind}`);
}

function roomAddress(r) {
  const exhibit = byId.get(r.id);
  if (r === here && exhibit?.crests.includes(crest)) return r.kind === "gallery" ? `/gallery/${r.family}/${crest}` : `${r.path}/${crest}`;
  return r.path;
}

function floorDrawing(floor) {
  const [x, y, u, v] = wide(floor);
  const size = u - x > 40 ? 2 : 2.3;
  const pad = 8;
  return `<svg class="building-plan" role="img" viewBox="${x - pad} ${y - pad} ${u - x + 2 * pad} ${v - y + 2 * pad}" aria-label="${esc(t("building.plan", { floor: floor.level }))}">
    <defs><pattern id="grid-lines" width="${building.grid}" height="${building.grid}" patternUnits="userSpaceOnUse"><path d="M${building.grid},0H0V${building.grid}"/></pattern>
    <pattern id="reserve-lines" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V2"/></pattern></defs>
    <rect x="${x - pad}" y="${y - pad}" width="${u - x + 2 * pad}" height="${v - y + 2 * pad}" fill="url(#grid-lines)"/>
    ${floor.rooms.map((r) => {
      const [[a, b], , [c, d]] = r.polygon;
      const code = roomCode(r);
      const label = roomLabel(r);
      const point = r === here ? `<circle class="map-here" cx="${c - 1.05}" cy="${b + 1.05}" r="0.75"/>` : "";
      const tag = r.path ? "a" : "g";
      const attrs = r.path ? ` href="${esc(translatedPath(roomAddress(r)))}" data-map-room="${r.id}" tabindex="-1"` : "";
      return `<${tag}${attrs} class="map-room map-${r.kind}${r.id === selected ? " selected" : ""}">
        <title>${esc(code ? `${code} · ${label}` : label)}</title><polygon points="${poly(r.polygon)}"/>
        ${code ? `<text class="map-code" x="${(a + c) / 2}" y="${(b + d) / 2}" font-size="${size}">${code}</text>` : ""}
        ${point}</${tag}>`;
    }).join("")}
    <path d="${outline(floor)}" class="map-outline" fill-rule="evenodd"/>
    ${floor.doors.map((door) => {
      const [a, b] = door.at, d = door.width / 2;
      const path = door.along === "x" ? `M${a - d},${b}h${door.width}` : `M${a},${b - d}v${door.width}`;
      return `<path d="${path}" class="map-door${door.kind === "entry" ? " entry" : ""}"/>`;
    }).join("")}
    <g class="map-north" transform="translate(${u + 4} ${y})"><path d="M0 5V0L-1.2 1.4M0 0l1.2 1.4"/><text y="-1.8">${esc(t("building.north"))}</text></g>
    <g class="map-scale" transform="translate(${x} ${v + 4})"><path d="M0 -1V0H${building.grid * 2}V-1"/><text x="${building.grid}" y="2.8">${esc(t("building.metres", { n: number(building.grid * 2) }))}</text></g>
  </svg>`;
}

function sectionDrawing() {
  const [left, , right] = wide(building.floors[0]);
  const scale = 1.6;
  const upper = building.floors.at(-1);
  const height = (upper.z + upper.height) * scale;
  return `<svg viewBox="${left - 5} ${-height - 6} ${right - left + 24} ${height + 13}" class="building-section" role="img" aria-label="${esc(t("building.section"))}">
    <path d="M${left - 5} 0H${right + 4}"/>
    ${building.floors.map((floor) => {
      const [x, , u] = wide(floor);
      const z = -(floor.z + floor.height) * scale;
      return `<rect x="${x}" y="${z}" width="${u - x}" height="${floor.height * scale}" class="${floor.level === level ? "selected" : ""}"/>
        <text x="${u + 3}" y="${z + floor.height * scale * 0.72}">${floor.level}F</text>`;
    }).join("")}
  </svg>`;
}

function detail() {
  const floor = building.floors[level - 1];
  const choice = floor.rooms.find((room) => room.id === selected);
  const items = floor.rooms.filter((room) => room.path);
  return `<label for="map-room">${t("building.roomPicker")}</label>
    <select id="map-room">
      <option value="">${t("finder.choose")}</option>
      ${items.map((room) => `<option value="${room.id}"${room === choice ? " selected" : ""}>${esc([roomCode(room), roomLabel(room)].filter(Boolean).join(" · "))}</option>`).join("")}
    </select>
    ${choice ? `<p class="building-room-info">${modelView || choice === here ? `<span class="building-dot"></span>${t("finder.here")} · ` : ""}${t("finder.floor", { floor: level })}${choice.works ? ` · ${t("grid.works", { n: number(choice.works) })}` : ""}</p>
    <a class="building-open" href="${esc(translatedPath(roomAddress(choice)))}">${t("building.openRoom")} <span aria-hidden="true">↗</span></a>` : ""}`;
}

function modelDrawing() {
  return `<div class="building-stage"></div>
    <p class="building-no-model" hidden role="status">${t("building.modelUnavailable")}</p>
    <div class="building-model-tools" hidden>
      <span id="building-model-help">${t("building.modelHelp")}</span>
      <div>
        <button type="button" data-model="out" aria-label="${esc(t("building.zoomOut"))}" title="${esc(t("building.zoomOut"))}">−</button>
        <button type="button" data-model="in" aria-label="${esc(t("building.zoomIn"))}" title="${esc(t("building.zoomIn"))}">+</button>
        <button type="button" data-model="reset" aria-label="${esc(t("building.resetView"))}" title="${esc(t("building.resetView"))}">↻</button>
      </div>
    </div>`;
}

function updateModelAvailability() {
  canvas.hidden = modelAvailable !== true;
  root.querySelector(".building-model-tools").hidden = modelAvailable !== true;
  root.querySelector(".building-no-model").hidden = modelAvailable !== false;
}

function render() {
  const floor = building.floors[level - 1];
  const options = building.floors.map(({ level: n }) =>
    `<button type="button" data-floor="${n}" aria-pressed="${n === level}" aria-label="${esc(t("finder.floor", { floor: n }))}">${n}F</button>`).join("");
  const drawingTitle = floor ? t("finder.floor", { floor: level }) : t("building.whole");
  document.title = `${t("building.title")} · Hyakumon`;
  root.innerHTML = `
    <header class="building-header"><a class="building-brand" href="${translatedPath("/")}" aria-label="${t("chrome.toEntrance")}"><span lang="ja">百紋</span></a>
      <a href="${esc(translatedPath(here?.path ? roomAddress(here) : "/directory"))}">${t(here?.path ? "book.backToGallery" : "chrome.directory")}</a>
      ${languageButton()}</header>
    <div class="building-title"><h1>${t("building.title")}</h1><p>${t("building.totals", { n: number(building.floors.length), area: number(Math.round(building.area)) })}</p></div>
    <nav class="building-views" aria-label="${t("building.title")}">
      <a data-view="plan" href="${esc(buildingAddress(false))}"${modelView ? "" : ' aria-current="page"'}>${t("building.planView")}</a>
      <a data-view="model" href="${esc(buildingAddress(true))}"${modelView ? ' aria-current="page"' : ""}>${t("building.modelView")}</a>
    </nav>
    <nav class="building-floors${modelView ? " building-model-floors" : ""}" aria-label="${t("building.floors")}">
      ${modelView ? `<button type="button" data-floor="0" aria-pressed="${level === 0}">${t("building.whole")}</button>` : ""}${options}</nav>
    <div class="building-grid">
      <section class="building-drawing" aria-labelledby="building-drawing-title">
        <div class="building-drawing-head"><h2 id="building-drawing-title">${drawingTitle}</h2>${floor ? `<span>${t("building.elevation", { z: number(floor.z) })}</span>` : ""}</div>
        ${modelView ? modelDrawing() : `${floorDrawing(floor)}
        <div class="building-legend"><span><i class="legend-gallery"></i>${t("chrome.gallery")}</span><span><i class="legend-reserve"></i>${t("building.reserve")}</span><span><i class="legend-core"></i>${t("building.cores")}</span><span><i class="building-dot"></i>${t("finder.here")}</span></div>`}
      </section>
      <aside class="building-side${modelView ? " building-model-side" : ""}">
        ${floor ? `<div class="building-detail">${detail()}</div>` : ""}
        <section class="building-facade"><h2>${t("building.section")}</h2>${sectionDrawing()}</section>
        ${modelView ? "" : `<section class="building-coverage"><h2>${t("building.coverage")}</h2>
          <dl><div><dt>${t("building.onDisplay")}</dt><dd>${number(hung.size)}</dd></div>
          <div><dt>${t("building.waiting")}</dt><dd>${number(owned.length - hung.size)}</dd></div>
          <div><dt>${t("building.variants")}</dt><dd>${number(variants)}</dd></div></dl>
        </section>`}
      </aside>
    </div>`;
  if (modelView) {
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", t("building.modelView"));
    canvas.setAttribute("aria-describedby", "building-model-help");
    root.querySelector(".building-stage").append(canvas);
    updateModelAvailability();
  }
}

function showRoom() {
  model?.show(level, building.floors[level - 1]?.rooms.find((room) => room.id === selected));
}

function selectRoom(id) {
  selected = id;
  if (modelView) {
    history.replaceState(null, "", buildingAddress(true));
    showRoom();
  }
  root.querySelector('[data-view="plan"]').href = buildingAddress(false);
  root.querySelector('[data-view="model"]').href = buildingAddress(true);
  root.querySelectorAll("[data-map-room]").forEach((anchor) => anchor.classList.toggle("selected", anchor.dataset.mapRoom === id));
  root.querySelector(".building-detail").innerHTML = detail();
}

root.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-floor]");
  if (tab) {
    level = Number(tab.dataset.floor);
    selected = hereFloor?.level === level ? here.id : null;
    if (modelView) {
      history.replaceState(null, "", buildingAddress(true));
      showRoom();
    } else {
      const url = new URL(location.href);
      url.searchParams.set("floor", level);
      history.replaceState(null, "", url);
    }
    render();
    root.querySelector(`[data-floor="${level}"]`).focus();
    return;
  }
  const control = event.target.closest("[data-model]")?.dataset.model;
  if (control === "reset") model?.reset();
  if (control === "in") model?.zoomBy(1.2);
  if (control === "out") model?.zoomBy(1 / 1.2);
  const pin = event.target.closest("[data-map-room]");
  if (!pin || pin.dataset.mapRoom === selected || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  selectRoom(pin.dataset.mapRoom);
});
root.addEventListener("change", (event) => {
  if (event.target.id !== "map-room") return;
  selectRoom(event.target.value);
  document.getElementById("map-room").focus();
});
render();
if (modelView) {
  const availability = (available) => {
    modelAvailable = available;
    updateModelAvailability();
  };
  import("./building-model.js").then(({ mountModel }) => {
    model = mountModel(canvas, building, availability);
    showRoom();
  }).catch(() => availability(false));
}
const picker = mountLanguage(languageDialog);
onLang(() => {
  if (linkLanguage) {
    const url = new URL(location.href);
    url.searchParams.set("lang", lang());
    history.replaceState(null, "", url);
  }
  render();
  picker.refresh();
});
document.documentElement.classList.remove("pending");
