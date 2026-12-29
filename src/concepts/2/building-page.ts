import building from "./building.js";
import catalogue from "./catalogue.js";
import { empty as emptyFamilies } from "./data/book-families.js";
import { BAY_HOUSES, GOLDEN, HOUSES, TOWER } from "./halls.js";
import { floorSvg, FACILITIES, OPEN_GROUND } from "./building-draw.js";
import { museumPlan } from "./plan.js";
import { describe as describeName, lang, localPath, number, numeral, t, type MessageKey } from "./i18n/index.js";
import { mountPageSignIn, siteHeader } from "./header.js";
import { currentId } from "./names.js";
import { mountLanguage } from "./picker.js";

import type { Box, Floor, Point, Room } from "./building-data.js";
import type { FloorTarget } from "./building-draw.js";
import type { LabelItem, ModelAnchor, mountModel } from "./building-model.js";
import type { ChoiceChangeDetail } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/choice-buttons/element.js";
import type { ViewChangeDetail, ViewControlsElement } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/view-controls/element.js";
import type { ViewState } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/view-controls/index.js";

const params = new URLSearchParams(location.search);
const exhibits = museumPlan(catalogue, TOWER, HOUSES, GOLDEN, BAY_HOUSES);
const byId = new Map(exhibits.map((room) => [room.key, room]));
const families = new Map(catalogue.families.map((family) => [family.id, family]));
const hung = new Set(exhibits.flatMap((room) => room.crests));
const owned = Object.keys(catalogue.crests);
const variants = owned.filter((id) => catalogue.crests[id]![7] === "variant").length;
const asked = (floor: Floor) => [...floor.rooms, ...floor.grounds].find((room) => room.id === params.get("room"));
// Lifts, stairs and restrooms keep one id on every floor, so the floor in the address says which is meant.
const hereFloor = building.floors.find((floor) => floor.level === Number(params.get("floor")) && asked(floor)) ?? building.floors.find(asked);
const here = hereFloor && asked(hereFloor);
const crest = currentId(params.get("crest") ?? "");
let modelView = params.get("view") === "3d";
let level = building.floors.find((floor) => floor.level === Number(params.get("floor")))?.level ?? hereFloor?.level ?? (modelView ? 0 : 1);
let selected = here && hereFloor?.level === level ? here.id : null;
let model: ReturnType<typeof mountModel>, modelAvailable: boolean | undefined;
let lastView: Partial<ViewState> | undefined;
let moving = false;
let marked: string | null = null, query = "";
let finder: typeof import("./plan-search.js") | undefined;
const canvas = document.createElement("canvas");
const labelLayer = document.createElement("div");
const layers = { glass: params.get("glass") !== "0", roof: params.get("roof") !== "0", above: params.get("above") === "1" };
const spinParam = params.get("spin");
let spin = spinParam === "left" || spinParam === "right" ? spinParam : "";
canvas.id = "building-canvas";
labelLayer.className = "model-labels";
labelLayer.setAttribute("aria-hidden", "true");
// The labels lie over the canvas, so a drag that starts on one is handed to the canvas; a press that stays put is still a click on the label.
labelLayer.addEventListener("pointerdown", (down) => {
  const done = () => {
    for (const type of ["pointermove", "pointerup", "pointercancel"] as const) removeEventListener(type, watch);
  };
  const watch = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    if (event.type !== "pointermove") return done();
    if (Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) <= 8) return;
    done();
    canvas.dispatchEvent(new PointerEvent("pointerdown", down));
    canvas.dispatchEvent(new PointerEvent("pointermove", event));
  };
  for (const type of ["pointermove", "pointerup", "pointercancel"] as const) addEventListener(type, watch);
});
const KAZOKU = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/view-controls/define.js";
const CHOICE = "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/choice-buttons/define.js";
const modes = document.createElement("kazoku-choice-buttons");
modes.setAttribute("value", modelView ? "3d" : "2d");
modes.setAttribute("theme", "light");
modes.setAttribute("no-label", "");
modes.innerHTML = '<option value="2d">2D</option><option value="3d">3D</option>';
const pressed = () => modes.shadowRoot?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
import(CHOICE).catch(() => {});

const root = document.createElement("main");
root.className = "building-page";
const languageDialog = document.querySelector<HTMLDialogElement>("#langs")!;
const header = document.createElement("header");
header.className = "building-header site-header";
document.body.replaceChildren(header, root, languageDialog);
mountPageSignIn();
document.documentElement.classList.add("has-building");
const sheet = document.createElement("link");
sheet.rel = "stylesheet";
sheet.href = "/building.css";
for (const settled of ["load", "error"]) sheet.addEventListener(settled, () => document.documentElement.classList.remove("pending"), { once: true });
document.head.append(sheet);

const esc = (text: unknown) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const poly = (ring: Point[]) => ring.map((p) => p.join(",")).join(" ");
const wide = (floor: Floor): Box => {
  const all = floor.outline.flat();
  const x = all.map((p) => p[0]), y = all.map((p) => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};
function buildingAddress(view: boolean) {
  const query = new URLSearchParams();
  if (view) query.set("view", "3d");
  if (level && (modelView || selected || new URLSearchParams(location.search).has("floor"))) query.set("floor", String(level));
  if (selected) query.set("room", selected);
  if (selected && selected === here?.id && crest) query.set("crest", crest);
  if (view) {
    if (!layers.glass) query.set("glass", "0");
    if (!layers.roof) query.set("roof", "0");
    if (layers.above) query.set("above", "1");
    if (spin) query.set("spin", spin);
  }
  return localPath(`/building${query.size ? `?${query}` : ""}`);
}
const roomCode = (r: Room) => {
  if (r.kind === "gallery") return `${String(r.number).padStart(3, "0")}${(r.part ?? 0) > 1 ? `·${r.part}` : ""}`;
  if (r.kind === "tower") return `${r.number}F`;
  if (r.kind === "samurai" || r.kind === "pavilion") return r.number ?? "";
  return "";
};

function roomLabel(r: Room) {
  if (r.kind === "gallery") return describeName("families", r.family!, families.get(r.family!)!);
  if (r.kind === "tower") return t("room.tower", { floor: r.number! });
  if (r.kind === "samurai") return t("room.samurai", { n: r.number!, total: BAY_HOUSES.length });
  if (r.kind === "hall") return t("room.golden");
  if (r.kind === "pavilion") return t("room.goldenInside", { n: numeral(r.number!) });
  if (r.kind === "book") return t("finder.book");
  return t(`building.${r.kind}`);
}

function roomAddress(r: Room) {
  const exhibit = byId.get(r.id);
  if (r === here && crest && exhibit?.crests.includes(crest)) return r.kind === "gallery" ? `/gallery/${r.family}/${crest}` : `${r.path}/${crest}`;
  return r.path ?? "";
}

const hitTarget = (r: FloorTarget) => {
  const tag = r.href ? "a" : "g";
  const attrs = r.href ? ` href="${esc(r.href)}"` : ' role="button"';
  return `<${tag}${attrs} class="map-hit map-hit-${r.kind}${r.selected ? " selected" : ""}" data-map-room="${r.id}" tabindex="0" aria-label="${esc(placeName(r.room))}"><polygon points="${poly(r.polygon)}"/></${tag}>`;
};

function floorDrawing(floor: Floor) {
  return floorSvg(floor, {
    name: roomLabel, code: roomCode, here: hereFloor === floor ? here : null, selected, hit: hitTarget,
    href: (r) => localPath(roomAddress(r)),
    ariaLabel: t("building.plan", { floor: floor.level }),
    north: t("building.north"), scale: t("building.metres", { n: number(building.grid * 5) }),
  });
}

const placeName = (r: Room) => [roomCode(r), roomLabel(r)].filter(Boolean).join(" · ");
const roomsOf = (floor: Floor) => [...floor.rooms, ...floor.grounds];

// The elevation is a stack of buttons, one for each floor and as wide as the picture, with the floor slider under it.
function sectionDrawing() {
  const [left, , right] = wide(building.floors[0]);
  // Each floor's strip is stretched to the card's width; its label is set as text, so that it is not stretched with it.
  const across = right - left + 24;
  return `<div class="building-elevation" role="group" aria-label="${esc(t("building.section"))}">
    ${building.floors.toReversed().map((floor) => {
      const [x, , u] = wide(floor);
      return `<button type="button" data-floor="${floor.level}" aria-label="${esc(t("finder.floor", { floor: floor.level }))} · ${floor.level}F"${floor.level === level ? ' aria-current="true"' : ""}>
        <svg viewBox="${left - 5} 0 ${across} 1" preserveAspectRatio="none" aria-hidden="true"><rect x="${x}" y="0" width="${u - x}" height="1" vector-effect="non-scaling-stroke"/></svg><span aria-hidden="true" style="left: ${((u + 3 - left + 5) / across) * 100}%">${floor.level}F</span></button>`;
    }).join("")}
  </div>
  <div class="building-slider${level ? "" : " whole"}" style="--pos: ${((level || building.floors.length) - 1) / (building.floors.length - 1)}">
    <div class="building-track" aria-hidden="true"><b></b>${building.floors.map((_, i) => `<i style="--at: ${i / (building.floors.length - 1)}"></i>`).join("")}</div>
    <input type="range" min="1" max="${building.floors.length}" step="1" value="${level || building.floors.length}" aria-label="${esc(t("building.floors"))}" aria-valuetext="${esc(level ? t("finder.floor", { floor: level }) : t("building.whole"))}" />
    <div class="building-marks" aria-hidden="true">${building.floors.map((floor, i) => `<span style="--at: ${i / (building.floors.length - 1)}">${floor.level}F</span>`).join("")}</div>
  </div>`;
}

const MARKS = 6;
const layerNames = ["glass", "roof", "above"] as const;
const marksOf = (r: Room, limit: number) => {
  const ids = byId.get(r.id)?.crests ?? [];
  if (ids.length <= limit + 2) limit = ids.length;
  return `<span class="map-marks">${ids.slice(0, limit).map((id) => `<span class="mark" data-crest="${esc(id)}" aria-hidden="true"></span>`).join("")}${ids.length > limit ? `<span class="map-more">${t("building.more", { n: number(ids.length - limit) })}</span>` : ""}</span>`;
};
const noteOf = (r: Room) => (["cafe", "shop", "info", "cloak"].includes(r.kind) ? t(`building.hours.${r.kind}` as MessageKey) : "");

function popup(r: Room, floor: Floor) {
  const name = roomLabel(r), code = roomCode(r);
  const works = r.works === undefined ? null : r.works;
  const meta = works === null ? t(`building.about.${r.kind}` as MessageKey) : `${t("finder.floor", { floor: floor.level })}${works ? ` · ${t("grid.works", { n: number(works) })}` : ""}`;
  const note = works === null && !OPEN_GROUND.includes(r.kind) ? noteOf(r) : "";
  return `<p class="map-pop-code">${code ? `${esc(code)} · ` : ""}${t(works === null ? "building.facility" : "chrome.gallery")}</p>
    <h3>${esc(name)}</h3><p class="map-pop-meta">${esc(meta)}</p>
    ${works ? marksOf(r, MARKS) : ""}${note ? `<p class="map-pop-note">${esc(note)}</p>` : ""}
    ${r.path ? `<a class="map-pop-open" href="${esc(localPath(roomAddress(r)))}">${t("building.openRoom")} <span aria-hidden="true">↗</span></a>` : ""}`;
}

function detail() {
  const floor = building.floors[level - 1];
  if (!floor) return "";
  const choice = roomsOf(floor).find((room) => room.id === selected);
  const options = (items: Room[]) => items.map((room) => `<option value="${room.id}"${room === choice ? " selected" : ""}>${esc(placeName(room))}</option>`).join("");
  const galleries = floor.rooms.filter((room) => room.path);
  const others = floor.rooms.filter((room) => !room.path && !["corridor", "concourse", "reserve"].includes(room.kind)).concat(floor.grounds.filter((g) => g.kind !== "plaza"));
  const works = choice?.works;
  return `<label for="map-room">${t("building.roomPicker")}</label>
    <select id="map-room">
      <option value="">${t("finder.choose")}</option>
      <optgroup label="${esc(t("building.galleries"))}">${options(galleries)}</optgroup>
      <optgroup label="${esc(t("building.facilities"))}">${options(others)}</optgroup>
    </select>
    ${choice ? `<p class="building-room-info">${modelView || choice === here ? `<span class="building-dot"></span>${t("finder.here")} · ` : ""}${works === undefined ? esc(t(`building.about.${choice.kind}` as MessageKey)) : `${t("finder.floor", { floor: level })}${works ? ` · ${t("grid.works", { n: number(works) })}` : ""}`}</p>
    ${works ? marksOf(choice, 10) : ""}
    ${choice.path ? `<a class="building-open" href="${esc(localPath(roomAddress(choice)))}">${t("building.openRoom")} <span aria-hidden="true">↗</span></a>` : ""}` : ""}`;
}

function modelDrawing() {
  return `<div class="map-pop" hidden></div>
    <p class="building-no-model" hidden role="status">${t("building.modelUnavailable")}</p>
    <div class="building-model-tools" hidden>
      <div class="building-layers" role="group" aria-label="${esc(t("building.layers"))}">
        <span>${t("building.layers")}</span>
        ${layerNames.map((name) => `<button type="button" data-layer="${name}" aria-pressed="${layers[name]}"${name === "above" && !level ? " disabled" : ""}>${t(`building.layer.${name}`)}</button>`).join("")}
      </div>
      <div class="building-layers"><button type="button" data-move aria-pressed="${moving}">${t("view.pan")}</button></div>
      <kazoku-view-controls layout="compact" controls="basic" immersive free-pan zoom-min="0.35" zoom-max="12" tilt-max="60" lang="${lang() === "ja" ? "ja" : "en"}" aria-describedby="building-model-help"></kazoku-view-controls>
      <span id="building-model-help">${t("building.modelHelp")}</span>
    </div>`;
}

function updateModelAvailability() {
  canvas.hidden = modelAvailable !== true;
  if (!modelView) return;
  root.querySelector<HTMLElement>(".building-loading")!.hidden = modelAvailable !== undefined;
  root.querySelector<HTMLElement>(".building-model-tools")!.hidden = modelAvailable !== true;
  root.querySelector<HTMLElement>(".building-no-model")!.hidden = modelAvailable !== false;
}

let before: ViewControlsElement | undefined, turning: boolean | undefined;

function render() {
  const floor = building.floors[level - 1];
  const options = building.floors.map(({ level: n }) =>
    `<button type="button" data-floor="${n}" aria-pressed="${n === level}" aria-label="${n}F · ${esc(t("finder.floor", { floor: n }))}">${n}F</button>`).join("");
  const drawingTitle = floor ? t("finder.floor", { floor: level }) : t("building.whole");
  document.title = `${t("building.title")} · Hyakumon`;
  // The controls are drawn anew with the page: what the visitor chose on them, and a turn under way, carry over to the new ones.
  const shown = root.querySelector<ViewControlsElement>("kazoku-view-controls");
  if (shown) [before, turning] = [shown, shown.state?.turning];
  const held = document.activeElement === modes;
  modes.setAttribute("label", t("finder.view"));
  header.innerHTML = siteHeader("plan", here?.path ? `<a class="header-back" href="${esc(localPath(roomAddress(here)))}">${t("book.backToGallery")}</a>` : "");
  root.innerHTML = `
    <div class="building-title"><h1>${t("building.title")}</h1><p>${t("building.totals", { n: number(building.floors.length), area: number(Math.round(building.area)) })}</p></div>
    <nav class="building-floors${modelView ? " building-model-floors" : ""}" aria-label="${t("building.floors")}">
      ${modelView ? `<button type="button" data-floor="0" aria-pressed="${level === 0}">${t("building.whole")}</button>` : ""}${options}</nav>
    <div class="building-search">
      <input type="search" class="finder-search" autocomplete="off" value="${esc(query)}" placeholder="${esc(t("building.search"))}" aria-label="${esc(t("building.search"))}" />
      <div class="building-hits" aria-live="polite"></div>
    </div>
    <div class="building-grid">
      <section class="building-drawing" aria-labelledby="building-drawing-title">
        <div class="building-drawing-head"><h2 id="building-drawing-title">${drawingTitle}</h2>${floor ? `<span>${t("building.elevation", { z: number(floor.z) })}</span>` : ""}</div>
        <div class="building-map">${modelView ? `<div class="building-stage${moving ? " moving" : ""}"><p class="building-loading" role="status">${t("building.loading")}</p></div>` : `<div class="building-plan-scroll">${floorDrawing(floor ?? building.floors[0])}</div>`}</div>
        ${modelView ? modelDrawing() : `<div class="map-pop" hidden></div>
        <div class="building-legend">${legend()}</div>`}
      </section>
      <aside class="building-side${modelView ? " building-model-side" : ""}">
        ${floor ? `<div class="building-detail">${detail()}</div>` : ""}
        <section class="building-facade"><h2>${t("building.section")}</h2>${sectionDrawing()}</section>
        ${modelView ? "" : `<section class="building-coverage"><h2>${t("building.coverage")}</h2>
          <dl><div><dt>${t("building.onDisplay")}</dt><dd>${number(hung.size)}</dd></div>
          <div><dt>${t("building.waiting")}</dt><dd>${number(owned.length - hung.size)}</dd></div>
          <div><dt>${t("building.variants")}</dt><dd>${number(variants)}</dd></div>
          <div><dt id="building-empty-count">${t("building.emptyFamilies")}</dt><dd>${number(emptyFamilies.length)}</dd></div></dl>
        </section>`}
        ${!modelView && emptyFamilies.length ? `<ul class="building-empty-families" aria-labelledby="building-empty-count">
          ${emptyFamilies.map(({ family, frame, page, row, col }) => `<li data-family="${esc(family)}">
            <span lang="ja">${esc(family)}</span><span class="building-coming">${t("building.coming")}</span>
            <small>${t("building.bookCell", { frame: number(frame), page: t(page === "L" ? "building.bookLeft" : "building.bookRight"), row: number(row), col: number(col) })}</small>
          </li>`).join("")}
        </ul>` : ""}
      </aside>
    </div>
    <a class="building-kamei" href="${localPath("/kamei")}">B1 · ${t("kamei.title")}</a>`;
  root.querySelector(".building-map")!.append(modes);
  if (held) pressed();
  if (modelView) {
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", t("building.modelView"));
    canvas.setAttribute("aria-describedby", "building-model-help");
    const stage = root.querySelector(".building-stage")!;
    stage.append(canvas, labelLayer);
    // A plain wheel scrolls the page; with Ctrl, Command, Alt or Shift it is meant for the model.
    stage.addEventListener("wheel", (event) => {
      if (event instanceof WheelEvent && !(event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)) event.stopPropagation();
    }, { capture: true, passive: true });
    updateModelAvailability();
    const bar = root.querySelector<ViewControlsElement>("kazoku-view-controls")!;
    bar.view = canvas;
    for (const name of ["axis", "pace", "direction", "tilt-direction", "roll-direction"]) {
      const chosen = before?.getAttribute(name);
      if (chosen) bar.setAttribute(name, chosen);
    }
    bar.words = Object.fromEntries(VIEW_WORDS.map((key) => [key, t(`view.${key}` as MessageKey)]));
    bar.addEventListener("kazoku-viewchange", (event) => {
      if (event instanceof CustomEvent) viewChanged(event, bar);
    });
    if (spin) {
      bar.setAttribute("direction", spin);
      bar.setAttribute("autoplay", "");
    }
    if (lastView && bar.set) bar.set(lastView);
    if (turning) bar.play();
    bar.toggleAttribute("flat", moving);
    // The model holds the view over the site itself; the bar's own limit, a share of the view, would stop short of it.
    bar.freePan = 100;
  }
  pop = null;
  popFor = null;
  markPlan();
  drawHits();
  loadMarks(root.querySelector(".building-detail") ?? root);
}

// The legend's entries are buttons: each lights up everything of its kind on the plan and dims the rest.
const LEGEND = [
  ["gallery", "legend-gallery", "chrome.gallery"], ["reserve", "legend-reserve", "building.reserve"], ["facility", "legend-facility", "building.facilities"],
  ["core", "legend-core", "building.cores"], ["garden", "legend-garden", "building.garden"], ["exit", "legend-exit", "building.exit"],
  ["main", "legend-main", "building.vestibule"], ["here", "building-dot", "finder.here"],
] as const;
const legend = () => LEGEND.filter(([kind]) => kind !== "here" || here).map(([kind, swatch, words]) =>
  `<button type="button" data-legend="${kind}" aria-pressed="${kind === marked}"><i class="${swatch}" aria-hidden="true"></i>${t(words)}</button>`).join("");

function markPlan() {
  const svg = root.querySelector<SVGSVGElement>(".building-plan");
  if (!svg) return;
  svg.querySelector(".map-marking")?.remove();
  if (!marked) return;
  const floor = building.floors[level - 1]!;
  const rooms = (test: (room: Room) => unknown) => roomsOf(floor).filter((room) => test(room)).map((room) => `<polygon points="${poly(room.polygon)}"/>`);
  const around = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="0.6"/>`;
  const shapes: Record<string, () => string[]> = {
    gallery: () => rooms((room) => room.path),
    reserve: () => rooms((room) => room.kind === "reserve"),
    facility: () => rooms((room) => FACILITIES.includes(room.kind) && room.kind !== "vestibule" && room.kind !== "entrance"),
    core: () => rooms((room) => room.kind === "stair" || room.kind === "lift"),
    garden: () => rooms((room) => room.kind === "garden" || room.kind === "court"),
    exit: () => [...svg.querySelectorAll(".map-exit rect")].map((sign) => around(Number(sign.getAttribute("x")) - 0.6, Number(sign.getAttribute("y")) - 0.6, 3.6, 3.6)),
    main: () => [...rooms((room) => room.kind === "vestibule" || room.kind === "entrance"), ...floor.doors.filter((door) => door.kind === "entry").map((door) => around(door.at[0] - 2, door.at[1], 4, 7))],
    here: () => (svg.querySelector(".map-here circle") ? [...svg.querySelectorAll(".map-here .ring")].map((ring) => around(Number(ring.getAttribute("cx")) - 3, Number(ring.getAttribute("cy")) - 3, 6, 6)) : []),
  };
  const holes = shapes[marked]!().join("");
  const [x, y, width, height] = svg.getAttribute("viewBox")!.split(" ");
  const whole = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  svg.insertAdjacentHTML("beforeend", `<g class="map-marking" aria-hidden="true"><mask id="map-mask"><rect ${whole} fill="#fff"/><g fill="#000">${holes}</g></mask><rect class="map-dim" ${whole} mask="url(#map-mask)"/><g class="map-lit">${holes}</g></g>`);
}

function showLegend(kind: string) {
  marked = kind === marked ? null : kind;
  if (marked === "here" && hereFloor && hereFloor.level !== level) {
    goToFloor(hereFloor.level);
    render();
  } else {
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-legend]")) button.setAttribute("aria-pressed", String(button.dataset.legend === marked));
    markPlan();
  }
  root.querySelector<HTMLButtonElement>(`[data-legend="${kind}"]`)?.focus({ preventScroll: true });
  if (marked === "here") root.querySelector(".map-here")?.scrollIntoView({ block: "center", inline: "center" });
}

// A room that is chosen is there to be seen: where a solid roof would cover it, Roof goes off, and stays off until it is pressed.
function uncover() {
  const floor = building.floors[level - 1];
  const room = floor?.rooms.find((each) => each.id === selected);
  if (!modelView || !layers.roof || !floor || !room) return;
  const [[x, y], , [u, v]] = room.polygon;
  const [cx, cy] = [(x + u) / 2, (y + v) / 2];
  if (!floor.roof.some(([[a, b], , [c, d]]) => cx >= a && cx <= c && cy >= b && cy <= d)) return;
  layers.roof = false;
  model?.layers(layers);
  root.querySelector('[data-layer="roof"]')?.setAttribute("aria-pressed", "false");
}

function goToFloor(floor: number) {
  level = floor;
  selected = here && hereFloor?.level === level ? here.id : null;
  uncover();
  if (modelView) {
    history.replaceState(null, "", buildingAddress(true));
    showRoom();
  } else {
    const url = new URL(buildingAddress(false), location.href);
    url.searchParams.set("floor", String(level));
    history.replaceState(null, "", url);
  }
}

function drawHits() {
  const list = root.querySelector<HTMLElement>(".building-hits")!;
  if (!query || !finder) {
    list.innerHTML = "";
    return;
  }
  const hits = finder.planHits(exhibits, query);
  list.innerHTML = hits.length
    ? hits.map((hit) => {
        const floor = building.floors.find((each) => each.rooms.some((room) => room.id === hit.room))!;
        const room = floor.rooms.find((each) => each.id === hit.room)!;
        const crest = hit.crest ? ` · ${catalogue.crests[hit.crest]![1]}` : "";
        return `<button type="button" data-hit="${room.id}">${esc(placeName(room))}${esc(crest)} <small>${floor.level}F</small></button>`;
      }).join("")
    : `<span>${t("finder.found", { n: 0 })}</span>`;
  const typed = query;
  if (!hits.length) void import("./did-you-mean.js").then(({ didYouMean }) => typed === query && list.childElementCount === 1 && list.insertAdjacentHTML("beforeend", didYouMean(typed)));
}

async function search() {
  finder ??= await import("./plan-search.js");
  drawHits();
  await finder.prepareSearch(drawHits);
}

/** Goes to a room a search found: its floor, the room lit, and its card. */
function findRoom(id: string) {
  const floor = building.floors.find((each) => each.rooms.some((room) => room.id === id));
  if (!floor) return;
  marked = null;
  if (floor.level !== level) {
    goToFloor(floor.level);
    render();
  }
  for (const button of root.querySelectorAll("[data-legend]")) button.setAttribute("aria-pressed", "false");
  markPlan();
  selectRoom(id);
  const room = root.querySelector<SVGElement>(`[data-map-room="${id}"]`);
  if (!room) return;
  room.scrollIntoView({ block: "center", inline: "center" });
  showPop(room, true);
  pinned = true;
}
root.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === "range") event.target.parentElement!.style.setProperty("--pos", String((event.target.valueAsNumber - 1) / (building.floors.length - 1)));
  if (!(event.target instanceof HTMLInputElement) || event.target.type !== "search") return;
  query = event.target.value.trim();
  search();
});
root.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement) || event.target.type !== "search") return;
  const first = root.querySelector<HTMLButtonElement>("[data-hit]");
  if (first) findRoom(first.dataset.hit!);
});

const VIEW_WORDS = ["group", "angle", "tilt", "roll", "tumble", "axis", "autoTurn", "front", "zoom", "zoomOut", "zoomIn", "fit", "centre", "pan", "panLeft", "panRight", "panUp", "panDown", "zoomLevel", "zoomReset", "more", "speed", "seconds", "minutes", "turnEvery", "secondsLong", "minutesLong", "secondLong", "minuteLong", "direction", "turnLeft", "turnRight", "slow", "medium", "fast", "gestures"];

function viewChanged(event: CustomEvent<ViewChangeDetail>, bar: ViewControlsElement) {
  const detail = event.detail;
  lastView = { yaw: detail.yaw, tilt: detail.tilt, roll: detail.roll, zoom: detail.zoom, panX: detail.panX, panY: detail.panY };
  model?.view(detail);
  // A finger on a label scrolls or turns as it would on the model under it.
  if (labelLayer && canvas) labelLayer.style.touchAction = canvas.style.touchAction;
  const held = model?.held();
  if (held) bar.set(held);
  if (["play", "pause", "auto"].includes(detail.reason) || detail.final) {
    const next = detail.turning ? (bar.getAttribute("direction") === "left" ? "left" : "right") : "";
    if (next !== spin) {
      spin = next;
      history.replaceState(null, "", buildingAddress(true));
    }
  }
}

function showRoom() {
  model?.show(level, building.floors[level - 1]?.rooms.find((room) => room.id === selected));
}

function labeller(item: LabelItem) {
  const name = (kind: string) => t(`building.${kind}` as MessageKey);
  if (item.kind === "wing") return { text: item.wing === "tower" ? t("finder.tower") : describeName("chapters", item.wing, catalogue.chapters.find((chapter) => chapter.id === item.wing)!), tier: 0 };
  const code = roomCode(item);
  switch (item.kind) {
    case "gallery": return { text: `${code} ${roomLabel(item)}`, tier: 2 };
    case "tower": return { text: String(code), tier: 1 };
    case "samurai": case "pavilion": return { text: roomLabel(item), tier: 2 };
    case "hall": return { text: roomLabel(item), tier: 1 };
    case "reserve": return { text: name("reserve"), tier: 3 };
    case "corridor": return null;
    case "stair": case "lift": return { text: name(item.kind), tier: 3 };
    case "vestibule": case "cafe": case "garden": return { text: roomLabel(item), tier: 0 };
    default: return { text: roomLabel(item), tier: 1 };
  }
}

function selectRoom(id: string | null) {
  selected = id;
  uncover();
  if (modelView) {
    history.replaceState(null, "", buildingAddress(true));
    showRoom();
  }
  for (const anchor of root.querySelectorAll<SVGElement>("[data-map-room]")) anchor.classList.toggle("selected", anchor.dataset.mapRoom === id);
  root.querySelector(".building-detail")!.innerHTML = detail();
  loadMarks(root.querySelector(".building-detail")!);
}

root.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const pointerType = event instanceof PointerEvent ? event.pointerType : "";
  const entry = event.target.closest<HTMLButtonElement>("[data-legend]");
  if (entry?.dataset.legend) return showLegend(entry.dataset.legend);
  const hit = event.target.closest<HTMLButtonElement>("[data-hit]");
  if (hit?.dataset.hit) return findRoom(hit.dataset.hit);
  const suggestion = event.target.closest<HTMLButtonElement>("[data-suggest]")?.dataset.suggest;
  if (suggestion) {
    const input = root.querySelector<HTMLInputElement>(".finder-search[type=search]")!;
    input.value = suggestion;
    return void input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const tab = event.target.closest<HTMLButtonElement>("[data-floor]");
  if (tab) {
    const from = tab.closest(".building-elevation") ? ".building-elevation" : ".building-floors";
    goToFloor(Number(tab.dataset.floor));
    render();
    root.querySelector<HTMLButtonElement>(`${from} [data-floor="${level}"]`)?.focus();
    return;
  }
  // With the whole building shown, the thumb already rests on the top floor, so a press there changes no value.
  if (event.target instanceof HTMLInputElement && event.target.type === "range" && !level) return slideTo(event.target);
  const move = event.target.closest<HTMLButtonElement>("[data-move]");
  if (move) {
    moving = !moving;
    move.setAttribute("aria-pressed", String(moving));
    root.querySelector(".building-stage")!.classList.toggle("moving", moving);
    root.querySelector("kazoku-view-controls")!.toggleAttribute("flat", moving);
    return;
  }
  const toggle = event.target.closest<HTMLButtonElement>("[data-layer]");
  if (toggle) {
    const name = layerNames.find((name) => name === toggle.dataset.layer);
    if (!name) return;
    layers[name] = !layers[name];
    toggle.setAttribute("aria-pressed", String(layers[name]));
    model?.layers(layers);
    history.replaceState(null, "", buildingAddress(true));
    return;
  }
  const tag = event.target.closest<HTMLElement>('.model-label[data-room]:not([data-room=""])');
  if (tag) {
    if (level && tag.dataset.room !== selected) selectRoom(tag.dataset.room ?? null);
    if (pointerType === "touch" || pointerType === "pen") showPop(tag, true);
    return;
  }
  const pin = event.target.closest<SVGElement>("[data-map-room]");
  if (!pin) return;
  const touch = pointerType === "touch" || pointerType === "pen";
  if (touch) event.preventDefault();
  else if (pin.dataset.mapRoom === selected || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  else event.preventDefault();
  if (pin.dataset.mapRoom !== selected) selectRoom(pin.dataset.mapRoom ?? null);
  showPop(pin, true);
  pinned = !touch;
});

let pop: HTMLElement | null, popFor: string | null, hideTimer: number | undefined, swapTimer: number | undefined, pinned = false;
let core: Promise<typeof import("./core.js")> | undefined;
function loadMarks(scope: ParentNode) {
  if (!scope.querySelector(".mark")) return;
  core ??= import("./core.js");
  core.then(({ fillMarks }) => fillMarks(scope)).catch(() => {});
}
function showPop(target: HTMLElement | SVGElement, now = false) {
  openPop(target.dataset.mapRoom ?? target.dataset.room, target.getBoundingClientRect(), Number(target.dataset.level) || level, now);
}
// A click pins the card to its room. While another room's card is open, passing over a room waits a moment before taking the card, so the pointer can cross neighbours on its way to the card.
function openPop(id: string | undefined, box: ModelAnchor, floorLevel: number, now = false) {
  clearTimeout(hideTimer);
  clearTimeout(swapTimer);
  pop = root.querySelector<HTMLElement>(".map-pop");
  if (!pop || (popFor === id && !pop.hidden)) return;
  if (!now && pinned) return;
  if (!now && !pop.hidden) {
    swapTimer = setTimeout(() => openPop(id, box, floorLevel, true), 250);
    return;
  }
  pinned = false;
  const floor = building.floors[floorLevel - 1];
  if (!floor || !id) return;
  const room = roomsOf(floor).find((item) => item.id === id);
  if (!room) return;
  pop.innerHTML = popup(room, floor);
  pop.hidden = false;
  popFor = id;
  const host = pop.parentElement!.getBoundingClientRect();
  const left = Math.max(8, Math.min(host.width - pop.offsetWidth - 8, box.left + box.width / 2 - host.left - pop.offsetWidth / 2));
  const above = box.top - host.top - pop.offsetHeight - 2;
  const top = above > 56 ? above : Math.min(box.bottom - host.top + 2, host.height - pop.offsetHeight - 8);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  loadMarks(pop);
}
function pickFromModel(id: string, floorLevel: number, box: ModelAnchor) {
  openPop(id, box, floorLevel);
}
function leaveModel(now?: boolean) {
  clearTimeout(hideTimer);
  clearTimeout(swapTimer);
  if (pinned) return;
  hideTimer = setTimeout(hidePop, now ? 0 : 220);
}
function hidePop() {
  clearTimeout(hideTimer);
  clearTimeout(swapTimer);
  if (pop) pop.hidden = true;
  popFor = null;
  pinned = false;
}
const near = (node: EventTarget | null) => node instanceof Element && node.closest(".map-hit, .map-pop, .model-label[data-room]:not([data-room=\"\"])");
root.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
  const hit = event.target.closest<SVGElement | HTMLElement>(".map-hit, .model-label[data-room]:not([data-room=\"\"])");
  if (hit) showPop(hit);
  else if (event.target.closest(".map-pop")) {
    clearTimeout(hideTimer);
    clearTimeout(swapTimer);
  }
});
root.addEventListener("pointerout", (event) => {
  if (event.pointerType !== "mouse" || !near(event.target)) return;
  clearTimeout(swapTimer);
  if (pinned || near(event.relatedTarget)) return;
  hideTimer = setTimeout(hidePop, 220);
});
root.addEventListener("focusin", (event) => {
  const hit = event.target instanceof Element ? event.target.closest<SVGElement>(".map-hit") : null;
  if (hit && !pinned) showPop(hit, true);
});
root.addEventListener("focusout", (event) => {
  if (near(event.target) && !near(event.relatedTarget) && !pinned) hidePop();
});
root.addEventListener("keydown", (event) => {
  if (!(event.target instanceof Element) || !["Enter", " "].includes(event.key)) return;
  const button = event.target.closest<SVGElement>('.map-hit[role="button"]');
  if (!button?.dataset.mapRoom) return;
  event.preventDefault();
  selectRoom(button.dataset.mapRoom);
  showPop(button, true);
});
document.addEventListener("pointerdown", (event) => {
  if (!near(event.target)) hidePop();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hidePop();
});
// The floor changes when the thumb comes to rest, not at every stop it is dragged across.
function slideTo(slider: HTMLInputElement) {
  if (Number(slider.value) === level) return;
  goToFloor(Number(slider.value));
  render();
  root.querySelector<HTMLInputElement>(".building-slider input")?.focus({ preventScroll: true });
}
root.addEventListener("keydown", (event) => {
  if (event.key === "End" && !level && event.target instanceof HTMLInputElement && event.target.type === "range") slideTo(event.target);
});
root.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === "range") return slideTo(event.target);
  if (!(event.target instanceof HTMLSelectElement) || event.target.id !== "map-room") return;
  selectRoom(event.target.value);
  document.getElementById("map-room")?.focus();
});
// A link may name a room that lies under a roof.
uncover();
if (modelView && !layers.roof && params.get("roof") !== "0") history.replaceState(null, "", buildingAddress(true));
render();
let loading = modelView ? openModel() : undefined;

async function openModel() {
  const viewer = import("./building-model.js").catch(() => null);
  await import(KAZOKU).catch(() => {});
  // Drawing the page again once the controls have loaded must not take the focus from a field already in use.
  if (modelView) {
    const FIELDS = ":is(a, button, input, select):not(kazoku-view-controls *)";
    const inUse = [...root.querySelectorAll<HTMLElement>(FIELDS)].findIndex((field) => field === document.activeElement);
    render();
    if (inUse >= 0) root.querySelectorAll<HTMLElement>(FIELDS)[inUse]?.focus({ preventScroll: true });
  }
  const availability = (available: boolean) => {
    modelAvailable = available;
    updateModelAvailability();
  };
  viewer.then((module) => {
    if (!module) return availability(false);
    model = module.mountModel(canvas, building, availability, { labels: labelLayer, pick: pickFromModel, leave: leaveModel });
    if (!model) return;
    model.layers(layers);
    model.labels(labeller);
    showRoom();
    if (lastView) model.view(lastView);
  }).catch(() => availability(false));
}

// The floor plan and the model are one map: the change is made in place.
let left = "";
function setMode(view: boolean) {
  hidePop();
  if (!view) left = `${level}/${selected}`;
  modelView = view;
  if (!view) level ||= 1;
  else if (!selected && !new URLSearchParams(location.search).has("floor")) level = 0;
  // A roof put back over the chosen room stays, unless another room or floor was chosen on the plan.
  if (view && left !== `${level}/${selected}`) uncover();
  history.replaceState(null, "", buildingAddress(view));
  // Before the canvas is back on the page, so that the model is at once on the floor chosen meanwhile.
  if (view) showRoom();
  // The other mode may be shorter, above all while the model loads: the page stays long enough not to jump.
  root.style.minHeight = `${scrollY + innerHeight - root.offsetTop}px`;
  render();
  pressed();
  if (!view) return;
  showRoom();
  loading ??= openModel();
}
modes.addEventListener("kazoku-choicechange", (event) => {
  const { value, reason } = (event as CustomEvent<ChoiceChangeDetail>).detail;
  for (const button of modes.shadowRoot!.querySelectorAll("button")) button.part.toggle("chosen", button.getAttribute("aria-checked") === "true");
  if (reason === "user") setMode(value === "3d");
});
mountLanguage(languageDialog);
