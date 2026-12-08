const WALL = [247, 243, 232];
const SLAB = [211, 203, 184];
const ROOF = [229, 223, 207];
const CORE = [216, 221, 206];
const ACCENT = [191, 49, 39];
const GRID = [226, 220, 205];

const rectangle = (x, y, u, v) => [[x, y], [u, y], [u, v], [x, v]];
const edges = (ring) => ring.map((point, i) => [point, ring[(i + 1) % ring.length]]);
const bounds = (points) => {
  const x = points.map((p) => p[0]), y = points.map((p) => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};

function surface(vertices) {
  const vertex = ([x, y, z], colour, shade = 1) => vertices.push(x, y, z, ...colour.map((c) => c * shade / 255));
  function quad(a, b, c, d, colour, shade) {
    for (const point of [a, b, c, c, d, a]) vertex(point, colour, shade);
  }
  const face = (ring, z, colour) => quad(...ring.map(([x, y]) => [x, y, z]), colour);
  function side([x, y], [u, v], bottom, top, colour) {
    const shade = x === u ? (y < v ? 0.78 : 0.92) : (x < u ? 0.86 : 0.95);
    quad([x, y, bottom], [u, v, bottom], [u, v, top], [x, y, top], colour, shade);
  }
  function box(ring, bottom, top, colour, cap = colour) {
    face(ring, top, cap);
    for (const [a, b] of edges(ring)) side(a, b, bottom, top, colour);
  }
  function plate(rings, bottom, top, colour) {
    // In each strip between corners, the horizontal edges alternate between solid and void.
    const boundary = rings.flatMap(edges);
    const cuts = [...new Set(rings.flat().map(([x]) => x))].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const x = cuts[i - 1], u = cuts[i];
      const ys = boundary.filter(([a, b]) => a[1] === b[1] && Math.min(a[0], b[0]) <= x && Math.max(a[0], b[0]) >= u)
        .map(([a]) => a[1]).sort((a, b) => a - b);
      for (let j = 0; j < ys.length; j += 2) {
        const ring = rectangle(x, ys[j], u, ys[j + 1]);
        face(ring, top, colour);
        face(ring, bottom, colour);
      }
    }
    for (const [a, b] of boundary) side(a, b, bottom, top, colour);
  }
  return { vertex, face, side, box, plate };
}

export function floorMesh(floor) {
  const vertices = [];
  const { face, side, box, plate } = surface(vertices);
  const { z, slab, height } = floor;
  plate([...floor.outline, ...floor.slabOpenings.map((ring) => [...ring].reverse())], z - slab, z, SLAB);

  const doors = new Map(floor.doors.map((door) => [door.id, door]));
  const cores = new Set(floor.cores.map((core) => core.id));
  for (const wall of floor.walls) {
    const axis = wall.from[0] === wall.to[0] ? 1 : 0;
    const lo = Math.min(wall.from[axis], wall.to[axis]), hi = Math.max(wall.from[axis], wall.to[axis]);
    const across = wall.from[1 - axis], half = wall.thickness / 2;
    const colour = wall.rooms.some((id) => cores.has(id)) ? CORE : WALL;
    const openings = wall.openings.map((id) => {
      const door = doors.get(id);
      return [Math.max(lo, door.at[axis] - door.width / 2), Math.min(hi, door.at[axis] + door.width / 2), door.height];
    });
    const cuts = [...new Set([lo, hi, ...openings.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      const opening = Math.max(0, ...openings.filter(([left, right]) => left < b && right > a).map(([, , h]) => h));
      const ring = axis ? rectangle(across - half, a, across + half, b) : rectangle(a, across - half, b, across + half);
      box(ring, z + opening, z + wall.height, colour, WALL);
      if (opening) face(ring, z + opening, colour);
    }
  }
  for (const { at: [x, y], width } of floor.columns) {
    const half = width / 2;
    box(rectangle(x - half, y - half, x + half, y + half), z, z + height - slab, WALL);
  }
  for (const core of floor.cores) {
    for (const shaft of core.shafts ?? []) {
      const [x, y, u, v] = bounds(shaft.polygon);
      const lining = floor.walls.find((wall) => wall.rooms.includes(core.id)).thickness;
      plate([rectangle(x - lining, y - lining, u + lining, v + lining), [...shaft.polygon].reverse()], z, z + height - slab, CORE);
    }
  }

  const openCount = vertices.length / 6;
  const roofEdges = new Map();
  for (const ring of floor.roof) {
    face(ring, z + height, ROOF);
    face(ring, z + height - slab, ROOF);
    for (const [a, b] of edges(ring)) {
      const key = [a.join(","), b.join(",")].sort().join("/");
      if (!roofEdges.delete(key)) roofEdges.set(key, [a, b]);
    }
  }
  for (const [a, b] of roofEdges.values()) side(a, b, z + height - slab, z + height, ROOF);
  return { vertices: new Float32Array(vertices), openCount };
}

export function mountModel(canvas, building, availability) {
  const gl = canvas.getContext("webgl", { alpha: false, powerPreference: "low-power" });
  if (!gl) {
    availability(false);
    return;
  }
  const floors = building.floors;
  const world = bounds(floors.flatMap((floor) => floor.outline.flat()));
  const pointers = new Map();
  let level = 0, room, azimuth, tilt, zoom, centre, size, frame, model;

  function buffer(vertices, openCount) {
    const handle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, handle);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    return { handle, count: vertices.length / 6, openCount };
  }

  function prepare() {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, `
        attribute vec3 point, paint;
        uniform vec3 centre, right, up, depth;
        varying vec3 colour;
        void main() {
          vec3 p = point - centre;
          gl_Position = vec4(dot(p, right), dot(p, up), dot(p, depth), 1.0);
          colour = paint;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        varying vec3 colour;
        void main() { gl_FragColor = vec4(colour, 1.0); }`],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return availability(false);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(244 / 255, 240 / 255, 228 / 255, 1);
    const positions = ["point", "paint"].map((name) => gl.getAttribLocation(program, name));
    positions.forEach((attribute) => gl.enableVertexAttribArray(attribute));
    const uniforms = ["centre", "right", "up", "depth"].map((name) => gl.getUniformLocation(program, name));
    const stages = floors.map((floor) => {
      const { vertices, openCount } = floorMesh(floor);
      return buffer(vertices, openCount);
    });
    const lines = [];
    const { vertex } = surface(lines);
    const grid = building.grid;
    const [x, y, u, v] = world.map((n, i) => Math.round(n / grid) + (i < 2 ? -4 : 4));
    for (let i = x; i <= u; i++) {
      vertex([i * grid, y * grid, -0.4], GRID);
      vertex([i * grid, v * grid, -0.4], GRID);
    }
    for (let i = y; i <= v; i++) {
      vertex([x * grid, i * grid, -0.4], GRID);
      vertex([u * grid, i * grid, -0.4], GRID);
    }
    model = { stages, positions, uniforms, grid: buffer(new Float32Array(lines)), pin: buffer(new Float32Array(0)) };
    availability(true);
    markRoom();
    requestDraw();
  }

  function markRoom() {
    if (!model) return;
    const vertices = [];
    if (room) {
      const z = floors[level - 1].z;
      surface(vertices).plate([room.polygon], z + 0.02, z + 0.03, ACCENT);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, model.pin.handle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    model.pin.count = vertices.length / 6;
  }

  function draw() {
    frame = null;
    if (!model || gl.isContextLost() || !centre || !canvas.clientWidth || !canvas.clientHeight) return;
    const scale = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = width / height;
    const view = Math.max(size[0] / aspect, size[1]) / zoom;
    const sx = Math.sin(azimuth), sy = Math.cos(azimuth), rise = Math.sin(tilt), run = Math.cos(tilt);
    const depth = Math.hypot(world[2] - world[0], world[3] - world[1], floors.at(-1).z + floors.at(-1).height);
    const [origin, right, up, distance] = model.uniforms;
    gl.uniform3fv(origin, centre);
    gl.uniform3f(right, sy / (view * aspect), -sx / (view * aspect), 0);
    gl.uniform3f(up, -sx * rise / view, -sy * rise / view, run / view);
    gl.uniform3f(distance, -sx * run / depth, -sy * run / depth, -rise / depth);
    function paint(mesh, mode, count = mesh.count) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.handle);
      model.positions.forEach((attribute, i) => gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 24, i * 12));
      gl.drawArrays(mode, 0, count);
    }
    paint(model.grid, gl.LINES);
    model.stages.slice(0, level || floors.length).forEach((mesh, i) => {
      paint(mesh, gl.TRIANGLES, i + 1 === level ? mesh.openCount : mesh.count);
    });
    paint(model.pin, gl.TRIANGLES);
  }

  function requestDraw() {
    if (frame == null) frame = requestAnimationFrame(draw);
  }

  function reset() {
    const floor = floors[level - 1];
    const [x, y, u, v] = room ? bounds(room.polygon) : floor ? bounds(floor.outline.flat()) : world;
    centre = [(x + u) / 2, (y + v) / 2, floor?.z ?? floors.at(-1).z * 0.24];
    size = [Math.max((u - x) * 0.58, (v - y) * 0.20, room ? 13 : 24),
      Math.max((v - y) * 0.44, (u - x) * 0.28, room ? 11 : 20)];
    azimuth = -0.43;
    tilt = floor ? 0.98 : 0.66;
    zoom = 1;
    requestDraw();
  }

  function zoomBy(factor) {
    zoom = Math.min(12, Math.max(0.35, zoom * factor));
    requestDraw();
  }

  function orbit(x, y) {
    azimuth -= x;
    tilt = Math.min(1.54, Math.max(0.13, tilt + y));
    requestDraw();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const other = [...pointers.values()].find((point) => point !== previous);
    const spacing = (point) => Math.hypot(point.clientX - other.clientX, point.clientY - other.clientY);
    if (other) {
      const before = spacing(previous), after = spacing(event);
      if (before && after) zoomBy(after / before);
    } else {
      orbit((event.clientX - previous.clientX) * 0.008, (event.clientY - previous.clientY) * 0.008);
    }
    pointers.set(event.pointerId, event);
  });
  canvas.addEventListener("lostpointercapture", (event) => pointers.delete(event.pointerId));
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoomBy(Math.exp(-Math.sign(event.deltaY) * 0.11));
  }, { passive: false });
  canvas.addEventListener("keydown", (event) => {
    const turns = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] };
    if (Object.hasOwn(turns, event.key)) orbit(...turns[event.key]);
    else if (event.key === "+" || event.key === "=") zoomBy(1.2);
    else if (event.key === "-") zoomBy(1 / 1.2);
    else if (event.key === "Home") reset();
    else return;
    event.preventDefault();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    model = null;
    availability(false);
  });
  canvas.addEventListener("webglcontextrestored", prepare);
  new ResizeObserver(requestDraw).observe(canvas);
  reset();
  prepare();
  return {
    show(nextLevel, nextRoom) {
      level = nextLevel;
      room = nextRoom;
      markRoom();
      reset();
    },
    zoomBy,
    reset,
  };
}
