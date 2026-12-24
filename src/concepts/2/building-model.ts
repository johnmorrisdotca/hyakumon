// The 3D model: native WebGL, one mesh per layer of each storey. The view (turn, tilt, zoom, move) arrives from the view controls; this draws it.
import { ACCENT, bounds, covered, edgeMesh, floorMesh, glassMesh, roofMesh, roomMesh, shellMesh, siteMesh, surface } from "./building-mesh.js";

export { floorMesh };

import type { Box, Building, Point, Point3, Room } from "./building-data.js";
import type { ViewState } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kazoku-ui@1.13.0/dist/view-controls/index.js";

export interface ModelAnchor { left: number; top: number; width: number; height: number; bottom: number }
interface ModelHost {
  labels?: HTMLElement | null;
  pick?: (id: string, level: number, rect: ModelAnchor) => void;
  leave?: (now?: boolean) => void;
}
export type LabelItem = Room | { kind: "wing"; id: string; wing: string };
type Labeller = (item: LabelItem) => { text: string; tier: number } | null;
interface Entry {
  id: string;
  level: number;
  text: string;
  tier: number;
  point: Point3;
  exposed: boolean;
  room?: boolean;
  wing?: boolean;
}
interface ModelBuffer { handle: WebGLBuffer | null; count: number; vertices: Float32Array }
interface Model {
  stages: { solid: ModelBuffer; roof: ModelBuffer; glass: ModelBuffer; bars: ModelBuffer; rooms: ModelBuffer; edge: ModelBuffer; slab: ModelBuffer; lines: ModelBuffer }[];
  positions: number[];
  uniforms: ReturnType<WebGLRenderingContext["getUniformLocation"]>[];
  ground: ModelBuffer;
  shadow: ModelBuffer;
  pin: ModelBuffer;
}

const CLEAR = [244, 240, 228] as const;
/** How long the picture takes to ease from one floor or room to the next, in milliseconds. */
const DURATION = 900;
const WHOLE_SLAB: Point = [-1000, 1000];
/** The floors above are drawn this strongly: against the site and sky, and, more lightly, where they lie over the floor that is cut to. */
const GHOST = { clear: { face: 0.38, line: 0.9 }, over: { face: 0.12, line: 0.4 } };
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const inside = (x: number, y: number, [a, b, c, d]: Box) => x >= a && x <= c && y >= b && y <= d;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
// A choice made while the picture is still moving starts off at once, so it does not stall on the way.
const out = (t: number) => 1 - (1 - t) ** 3;
/** What the picture is framed on: `cut` counts the storeys standing, and one more than there are is the whole building with its roofs. */
interface Shot { cut: number; centre: Point3; size: Point; tilt: number }

export function mountModel(canvas: HTMLCanvasElement, building: Building, availability: (available: boolean) => void, host: ModelHost = {}) {
  const context = canvas.getContext("webgl", { alpha: false, stencil: true, powerPreference: "low-power" });
  if (!context) {
    availability(false);
    return;
  }
  const gl = context;
  const floors = building.floors;
  const world = bounds(floors.flatMap((floor) => floor.outline.flat()));
  let level = 0, room: Room | null | undefined;
  let base: { azimuth: number; tilt: number }, size: Point, centre: Point3;
  let cut = floors.length + 1, drawn = false;
  let tween: { from: Shot; to: Shot; start: number | null; ease: (t: number) => number } | null = null;
  let model: Model | null = null, frame: number | null = null;
  let entries: Entry[] = [], labeller: Labeller | null = null;
  let view = { yaw: 0, tilt: 0, roll: 0, zoom: 1, panX: 0, panY: 0 };
  let layers = { glass: true, roof: true, above: false };
  let site: Box = world;
  const layer = host.labels;
  const pool: HTMLSpanElement[] = [];

  function buffer(vertices: Float32Array<ArrayBuffer>) {
    const handle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, handle);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    return { handle, count: vertices.length / 6, vertices };
  }

  function prepare() {
    const program = gl.createProgram();
    if (!program) return availability(false);
    for (const [type, source] of [
      [gl.VERTEX_SHADER, `
        attribute vec3 point, paint;
        uniform vec3 centre, right, up, depth;
        uniform vec2 shift;
        uniform float lift;
        varying vec3 colour;
        varying float height;
        void main() {
          height = point.z + lift;
          vec3 p = vec3(point.xy, height) - centre;
          gl_Position = vec4(dot(p, right) + shift.x, dot(p, up) + shift.y, dot(p, depth), 1.0);
          colour = paint;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform float alpha;
        uniform vec2 slice;
        varying vec3 colour;
        varying float height;
        void main() {
          if (height < slice.x || height > slice.y) discard;
          gl_FragColor = vec4(colour, alpha);
        }`],
    ] as const) {
      if (type === undefined) return availability(false);
      const shader = gl.createShader(type);
      if (!shader) return availability(false);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return availability(false);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(CLEAR[0] / 255, CLEAR[1] / 255, CLEAR[2] / 255, 1);
    const positions = ["point", "paint"].map((name) => gl.getAttribLocation(program, name));
    for (const attribute of positions) gl.enableVertexAttribArray(attribute);
    const uniforms = ["centre", "right", "up", "depth", "shift", "alpha", "slice", "lift"].map((name) => gl.getUniformLocation(program, name));
    const ground = siteMesh(building);
    site = ground.site;
    const stages = floors.map((floor) => {
      const { vertices, openCount } = floorMesh(floor, true);
      const { glass, frame: bars } = glassMesh(floor);
      const shell = shellMesh(floor);
      return {
        solid: buffer(vertices.subarray(0, openCount * 6)), roof: buffer(roofMesh(floor)), glass: buffer(glass), bars: buffer(bars),
        rooms: buffer(roomMesh(floor)), edge: buffer(edgeMesh(floor)), slab: buffer(shell.slab), lines: buffer(shell.lines),
      };
    });
    model = { stages, positions, uniforms, ground: buffer(ground.opaque), shadow: buffer(ground.shadow), pin: buffer(new Float32Array(0)) };
    availability(true);
    markRoom();
    requestDraw();
  }

  function markRoom() {
    if (!model) return;
    const vertices: number[] = [];
    if (room) {
      const z = floors[level - 1]!.z;
      surface(vertices).plate([room.polygon], z + 0.06, z + 0.08, ACCENT);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, model.pin.handle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    model.pin.count = vertices.length / 6;
  }

  function camera() {
    const w = canvas.clientWidth, h = canvas.clientHeight, aspect = w / h;
    const azimuth = base.azimuth - rad(view.yaw);
    const tilt = Math.min(1.54, Math.max(0.13, base.tilt - rad(view.tilt)));
    const scale = Math.max(size[0] / aspect, size[1]) / view.zoom;
    const sx = Math.sin(azimuth), sy = Math.cos(azimuth), rise = Math.sin(tilt), run = Math.cos(tilt);
    const depth = Math.hypot(world[2] - world[0], world[3] - world[1], floors.at(-1)!.z + floors.at(-1)!.height) * 1.6;
    // Roll turns the picture about the line of sight, anticlockwise for a positive angle.
    const cos = Math.cos(rad(view.roll)), sin = Math.sin(rad(view.roll));
    const across: Point3 = [sy, -sx, 0], upward: Point3 = [-sx * rise, -sy * rise, run];
    return {
      w, h,
      right: [0, 1, 2].map((i) => (across[i]! * cos - upward[i]! * sin) / (scale * aspect)) as Point3,
      up: [0, 1, 2].map((i) => (across[i]! * sin + upward[i]! * cos) / scale) as Point3,
      depth: [-sx * run / depth, -sy * run / depth, -rise / depth] satisfies Point3,
      shift: [view.panX / (w / 2), -view.panY / (h / 2)] satisfies Point,
    };
  }

  const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function project(point: Point3, cam: ReturnType<typeof camera>): Point3 {
    const p: Point3 = [point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]];
    const x = dot(p, cam.right) + cam.shift[0], y = dot(p, cam.up) + cam.shift[1];
    return [(x + 1) / 2 * cam.w, (1 - y) / 2 * cam.h, dot(p, cam.depth)];
  }
  function unproject(px: number, py: number, z: number, cam: ReturnType<typeof camera>): Point {
    const nx = (px / cam.w) * 2 - 1 - cam.shift[0], ny = 1 - (py / cam.h) * 2 - cam.shift[1];
    const lhs = nx - cam.right[2] * (z - centre[2]), rhs = ny - cam.up[2] * (z - centre[2]);
    const [a, b] = cam.right, [c, d] = cam.up;
    const det = a * d - b * c;
    return [centre[0] + (lhs * d - b * rhs) / det, centre[1] + (a * rhs - c * lhs) / det];
  }

  /** The top storey standing at this cut, how much of it stands, and the height the picture is sliced at. */
  function storeys(at: number) {
    const top = Math.min(floors.length, Math.max(1, Math.ceil(at - 1e-6)));
    const risen = at - (top - 1);
    const floor = floors[top - 1]!;
    return { top, whole: at > floors.length, limit: risen < 1 - 1e-6 ? floor.z + Math.max(0.4, risen * floor.height) : WHOLE_SLAB[1] };
  }

  function advance(now: number) {
    if (!tween) return;
    tween.start ??= now;
    const t = Math.min(1, Math.max(0, (now - tween.start) / DURATION));
    place(tween.from, tween.to, tween.ease(t));
    if (t < 1) return requestDraw();
    tween = null;
    delete canvas.dataset.moving;
  }

  function place(from: Shot, to: Shot, t: number) {
    cut = mix(from.cut, to.cut, t);
    centre = [mix(from.centre[0], to.centre[0], t), mix(from.centre[1], to.centre[1], t), mix(from.centre[2], to.centre[2], t)];
    size = [mix(from.size[0], to.size[0], t), mix(from.size[1], to.size[1], t)];
    base = { azimuth: base.azimuth, tilt: mix(from.tilt, to.tilt, t) };
  }

  function draw(now: number) {
    frame = null;
    advance(now);
    if (!model || gl.isContextLost() || !centre || !canvas.clientWidth || !canvas.clientHeight) return;
    const scale = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const cam = camera();
    const { positions } = model;
    const [origin = null, right = null, up = null, distance = null, shift = null, alpha = null, slice = null, lift = null] = model.uniforms;
    gl.uniform3fv(origin, centre);
    gl.uniform3fv(right, cam.right);
    gl.uniform3fv(up, cam.up);
    gl.uniform3fv(distance, cam.depth);
    gl.uniform2fv(shift, cam.shift);
    gl.uniform1f(alpha, 1);
    gl.uniform2fv(slice, WHOLE_SLAB);
    gl.uniform1f(lift, 0);
    function paint(mesh: ModelBuffer) {
      if (!mesh.count) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.handle);
      for (const [i, attribute] of positions.entries()) gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 24, i * 12);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    paint(model.ground);
    paint(model.shadow);
    const { top, whole, limit } = storeys(cut);
    const shown = model.stages.slice(0, top);
    // The floor that is cut to is marked, so that what stands above it can be drawn more lightly there.
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    shown.forEach((stage, i) => {
      const last = i + 1 === top && !whole;
      if (last) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, 1, 0xff);
        gl.uniform2fv(slice, [WHOLE_SLAB[0], limit]);
      }
      paint(stage.solid);
      paint(stage.rooms);
      if (layers.glass) paint(stage.bars);
      if (layers.roof) {
        // While a storey is still rising or sinking its roof rides on the walls, so that it arrives with them.
        const riding = last && limit < WHOLE_SLAB[1];
        if (riding) {
          gl.uniform1f(lift, limit - floors[i]!.z - floors[i]!.height);
          gl.uniform2fv(slice, WHOLE_SLAB);
        }
        paint(stage.roof);
        if (riding) {
          gl.uniform1f(lift, 0);
          gl.uniform2fv(slice, [WHOLE_SLAB[0], limit]);
        }
      }
      if (last) paint(stage.edge);
    });
    if (!whole) paint(model.pin);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.uniform1f(alpha, 0.3);
    if (layers.glass) shown.forEach((stage, i) => {
      gl.uniform2fv(slice, [WHOLE_SLAB[0], i + 1 === top ? limit : WHOLE_SLAB[1]]);
      paint(stage.glass);
    });
    gl.depthMask(true);
    paintAbove(top, limit, paint, alpha, slice);
    canvas.dataset.cut = String(Math.round(cut * 1000) / 1000);
    drawn = true;
    if (!tween) placeLabels(cam);
  }

  // The floors above the cut, as pale shells. Each pixel takes only the nearest face, so that many floors do not add up to a solid block.
  function paintAbove(top: number, limit: number, paint: (mesh: ModelBuffer) => void, alpha: WebGLUniformLocation | null, slice: WebGLUniformLocation | null) {
    const from = limit < WHOLE_SLAB[1] ? top - 1 : top;
    const above = layers.above ? model!.stages.slice(from) : [];
    canvas.dataset.above = above.map((_, i) => from + i + 1).join(" ");
    if (!above.length) return;
    const each = (meshes: (stage: Model["stages"][number]) => ModelBuffer[]) => above.forEach((stage, i) => {
      gl.uniform2fv(slice, [from + i + 1 === top ? limit : WHOLE_SLAB[0], WHOLE_SLAB[1]]);
      for (const mesh of meshes(stage)) paint(mesh);
    });
    const faces = (stage: Model["stages"][number]) => [stage.slab, ...(layers.glass ? [stage.glass, stage.bars] : []), ...(layers.roof ? [stage.roof] : [])];
    gl.enable(gl.STENCIL_TEST);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.depthFunc(gl.LEQUAL);
    for (const [part, meshes] of [["line", (stage: Model["stages"][number]) => [stage.lines]], ["face", faces]] as const) {
      if (part === "face") {
        gl.disable(gl.BLEND);
        gl.colorMask(false, false, false, false);
        each(meshes);
        gl.colorMask(true, true, true, true);
        gl.enable(gl.BLEND);
      }
      for (const [mark, strength] of [[0, GHOST.clear], [1, GHOST.over]] as const) {
        gl.stencilFunc(gl.EQUAL, mark, 0xff);
        gl.uniform1f(alpha, strength[part]);
        each(meshes);
      }
    }
    gl.depthFunc(gl.LESS);
    gl.disable(gl.STENCIL_TEST);
  }

  function hideLabels() {
    for (const node of pool) node.hidden = true;
  }

  function requestDraw() {
    if (frame == null && canvas.isConnected) frame = requestAnimationFrame(draw);
  }

  // Labels: a pill for each room worth naming, kept apart, the nearer and more important first.
  function buildEntries() {
    entries = [];
    if (!labeller) return;
    for (const floor of floors) {
      const roofs = floor.roof.map((ring) => bounds(ring));
      const things = [...floor.rooms, ...(floor.level === 1 ? floor.grounds : [])];
      for (const item of things) {
        const said = labeller(item);
        if (!said) continue;
        const [x, y, u, v] = bounds(item.polygon);
        const cx = (x + u) / 2, cy = (y + v) / 2;
        entries.push({ id: item.id, level: floor.level, text: said.text, tier: said.tier, point: [cx, cy, item.kind === "garden" || item.kind === "court" || item.kind === "plaza" ? 1.2 : floor.z + 1.6],
          exposed: roofs.some((box) => inside(cx, cy, box)), room: true });
      }
    }
    const wings: [string, string, number][] = [...Object.entries(building.wings).map(([id, wing]): [string, string, number] => [id, `${id}/corridor`, wing.floors]), ["tower", "tower/corridor", floors.length]];
    for (const [id, corridor, count] of wings) {
      const said = labeller({ kind: "wing", id: `wing/${id}`, wing: id });
      const top = floors[count - 1];
      const item = top?.rooms.find((entry) => entry.id === corridor);
      if (!said || !item || !top) continue;
      const [x, y, u, v] = bounds(item.polygon);
      entries.push({ id: `wing/${id}`, level: count, text: said.text, tier: 0, point: [(x + u) / 2, (y + v) / 2, top.z + top.height + 1], exposed: true, wing: true });
    }
  }

  function placeLabels(cam: ReturnType<typeof camera>) {
    if (!layer) return;
    const peeled = !layers.roof;
    const wanted = entries.filter((entry) => {
      // Under the roof of the floor that is cut to, a room is out of sight, even where the roof's edge would let a corner of its label past.
      if (level) return entry.level === level && !entry.wing && !(entry.exposed && !peeled);
      if (entry.wing) return !peeled;
      if (entry.tier === 0) return peeled ? entry.exposed : entry.level === 1;
      if (!peeled || !entry.exposed) return false;
      return entry.tier === 1 ? view.zoom >= 1.2 : view.zoom >= 2;
    });
    const placed: Box[] = [];
    const onStage = wanted.map((entry) => ({ entry, at: project(entry.point, cam) }))
      .filter(({ at }) => at[0] > 0 && at[0] < cam.w && at[1] > 0 && at[1] < cam.h);
    const meshes = model!.stages.slice(0, level || floors.length).flatMap((stage) => [stage.solid, ...(layers.roof ? [stage.roof] : [])]);
    const near = 0.3 / Math.hypot(world[2] - world[0], world[3] - world[1], floors.at(-1)!.z + floors.at(-1)!.height) / 1.6;
    // Three points across each pill, so that a column or a post in front of the middle does not hide it.
    const hidden = covered(onStage.flatMap(({ at }) => [-16, 0, 16].map((aside): Point3 => [at[0] + aside, at[1], at[2]])), meshes.map((mesh) => mesh.vertices), (point) => project(point, cam), near);
    const ordered = onStage.filter((_, i) => !(hidden[i * 3] && hidden[i * 3 + 1] && hidden[i * 3 + 2]))
      .sort((a, b) => a.entry.tier - b.entry.tier || a.at[2] - b.at[2]);
    let used = 0;
    for (const { entry, at } of ordered) {
      const wide = Math.min(190, 18 + entry.text.length * 6.8), tall = 22;
      const box: Box = [at[0] - wide / 2, at[1] - tall / 2, at[0] + wide / 2, at[1] + tall / 2];
      if (placed.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) continue;
      placed.push(box);
      let node = pool[used];
      if (!node) {
        node = document.createElement("span");
        node.className = "model-label";
        layer.append(node);
        pool[used] = node;
      }
      used++;
      if (node.textContent !== entry.text) node.textContent = entry.text;
      node.hidden = false;
      node.dataset.room = entry.room ? entry.id : "";
      node.dataset.level = String(entry.level);
      node.dataset.tier = String(entry.tier);
      node.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) translate(-50%, -50%)`;
    }
    for (let i = used; i < pool.length; i++) pool[i]!.hidden = true;
  }

  function pick(event: PointerEvent) {
    if (!level || !model) return null;
    const rect = canvas.getBoundingClientRect();
    const floor = floors[level - 1];
    if (!floor) return null;
    const cam = camera();
    const [x, y] = unproject(event.clientX - rect.left, event.clientY - rect.top, floor.z, cam);
    // A solid roof between the eye and that spot hides what is there, so there is nothing to point at.
    const roofs = layers.roof ? model.stages.slice(0, level).map((stage) => stage.roof.vertices) : [];
    if (covered([project([x, y, floor.z], cam)], roofs, (point) => project(point, cam), 0.001)[0]) return null;
    return [...floor.rooms, ...floor.grounds].find((item) => inside(x, y, bounds(item.polygon))) ?? null;
  }
  const near = (event: PointerEvent): ModelAnchor => ({ left: event.clientX - 14, top: event.clientY - 14, width: 28, height: 28, bottom: event.clientY + 14 });

  let hovered: string | null = null, downAt: Point3 | null = null;
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const found = pick(event);
    if (found?.id === hovered) return;
    hovered = found?.id ?? null;
    if (found) host.pick?.(found.id, level, near(event));
    else host.leave?.();
  });
  canvas.addEventListener("pointerleave", (event) => {
    if (event.relatedTarget instanceof Element && event.relatedTarget.closest(".model-label, .map-pop")) return;
    hovered = null;
    host.leave?.();
  });
  canvas.addEventListener("pointerdown", (event) => { downAt = [event.clientX, event.clientY, event.button]; });
  canvas.addEventListener("pointerup", (event) => {
    if (!downAt || downAt[2] !== 0 || event.pointerType === "mouse" || Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) > 8) return;
    const found = pick(event);
    if (found) host.pick?.(found.id, level, near(event));
    else host.leave?.(true);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("mousedown", (event) => { if (event.button === 1) event.preventDefault(); });
  canvas.addEventListener("auxclick", (event) => event.preventDefault());
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    model = null;
    availability(false);
  });
  canvas.addEventListener("webglcontextrestored", prepare);
  new ResizeObserver(requestDraw).observe(canvas);

  function frameFloor(): Shot {
    const floor = floors[level - 1];
    const [x, y, u, v] = room ? bounds(room.polygon) : floor ? bounds(floor.outline.flat()) : world;
    centre = [(x + u) / 2, (y + v) / 2, floor?.z ?? floors.at(-1)!.z * 0.24];
    const loose = floor ? 1.3 : 1.34;
    size = [Math.max((u - x) * 0.58, (v - y) * 0.20, room ? 13 : 24) * loose, Math.max((v - y) * 0.44, (u - x) * 0.28, room ? 11 : 20) * loose];
    base = { azimuth: -0.43, tilt: floor ? 0.98 : 0.66 };
    if (floor && !room) {
      const sx = Math.sin(base.azimuth), sy = Math.cos(base.azimuth), rise = Math.sin(base.tilt), run = Math.cos(base.tilt);
      for (const [px, py] of floor.outline.flat()) for (const pz of [0, floor.height]) {
        const dx = px - centre[0], dy = py - centre[1];
        size = [Math.max(size[0], Math.abs(dx * sy - dy * sx) * 1.06), Math.max(size[1], Math.abs(pz * run - (dx * sx + dy * sy) * rise) * 1.06)];
      }
    }
    return { cut: level || floors.length + 1, centre, size, tilt: base.tilt };
  }
  function moveTo(animate: boolean) {
    const from: Shot = { cut, centre, size, tilt: base.tilt };
    const to = frameFloor();
    const still = !animate || !drawn || !model || !canvas.isConnected || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      tween = null;
      delete canvas.dataset.moving;
      cut = to.cut;
      return;
    }
    place(from, to, 0);
    tween = { from, to, start: null, ease: tween ? out : inOut };
    canvas.dataset.moving = "true";
    hideLabels();
    host.leave?.(true);
  }
  cut = frameFloor().cut;
  prepare();
  return {
    show(nextLevel: number, nextRoom?: Room | null) {
      const changed = nextLevel !== level || nextRoom !== room;
      level = nextLevel;
      room = nextRoom;
      if (changed) moveTo(true);
      markRoom();
      requestDraw();
    },
    view(detail: Partial<ViewState>) {
      view = { yaw: detail.yaw ?? 0, tilt: detail.tilt ?? 0, roll: detail.roll ?? 0, zoom: detail.zoom ?? 1, panX: detail.panX ?? 0, panY: detail.panY ?? 0 };
      requestDraw();
    },
    /** The pan that keeps the middle of the stage over the site, when the view has been moved past it. */
    held() {
      if (tween || !canvas.clientWidth || !canvas.clientHeight) return null;
      const cam = camera(), [x, y, u, v] = site;
      const [px, py] = unproject(cam.w / 2, cam.h / 2, 0, cam);
      const cx = Math.min(u, Math.max(x, px)), cy = Math.min(v, Math.max(y, py));
      if (Math.abs(cx - px) < 0.01 && Math.abs(cy - py) < 0.01) return null;
      const at = project([cx, cy, 0], cam);
      return { panX: view.panX - (at[0] - cam.w / 2), panY: view.panY - (at[1] - cam.h / 2) };
    },
    layers(next: Partial<typeof layers>) {
      layers = { ...layers, ...next };
      requestDraw();
    },
    labels(next: Labeller) {
      labeller = next;
      buildEntries();
      requestDraw();
    },
  };
}
