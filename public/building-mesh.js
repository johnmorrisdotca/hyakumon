export const WALL = [247, 243, 232];
export const SLAB = [211, 203, 184];
export const ROOF = [229, 223, 207];
export const CORE = [216, 221, 206];
export const ACCENT = [191, 49, 39];
export const GLASS = [176, 206, 218];
export const FRAME = [74, 82, 88];
export const LAWN = [178, 205, 132];
export const BASE = [236, 232, 220];
const SHELL = [96, 122, 142];
const SHELL_EDGE = [70, 94, 114];
const ROOM = {
    gallery: [205, 216, 190], tower: [232, 211, 163], samurai: [232, 211, 163], pavilion: [232, 211, 163], hall: [232, 211, 163],
    reserve: [228, 224, 210], toilets: [196, 216, 226], accessible: [172, 200, 232], shop: [236, 212, 196], cafe: [236, 212, 196],
    info: [236, 212, 196], cloak: [236, 212, 196], book: [236, 212, 196], entrance: [243, 230, 207], vestibule: [243, 230, 207],
    concourse: [247, 243, 232], corridor: [247, 243, 232], stair: [196, 198, 187], lift: [196, 198, 187],
};
const BLOCKS = { cafe: [[222, 166, 112], 1, 0.9], shop: [[206, 124, 104], 1.4, 1.2], info: [[236, 190, 96], 1.1, 2.2], cloak: [[168, 140, 200], 1.9, 1.4],
    toilets: [[120, 168, 200], 1.5, 1.0], accessible: [[88, 140, 214], 1.5, 1.0], book: [[190, 150, 112], 1.6, 1.2] };
const rectangle = (x, y, u, v) => [[x, y], [u, y], [u, v], [x, v]];
const edges = (ring) => ring.map((point, i) => [point, ring[(i + 1) % ring.length]]);
export const bounds = (points) => {
    const x = points.map((p) => p[0]), y = points.map((p) => p[1]);
    return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};
export function surface(vertices) {
    const vertex = ([x, y, z], colour, shade = 1) => vertices.push(x, y, z, ...colour.map((c) => c * shade / 255));
    function quad(a, b, c, d, colour, shade = 1) {
        for (const point of [a, b, c, c, d, a])
            vertex(point, colour, shade);
    }
    const atHeight = ([x, y], z) => [x, y, z];
    const face = ([a, b, c, d], z, colour) => quad(atHeight(a, z), atHeight(b, z), atHeight(c, z), atHeight(d, z), colour);
    function side([x, y], [u, v], bottom, top, colour) {
        const shade = x === u ? (y < v ? 0.78 : 0.92) : (x < u ? 0.86 : 0.95);
        quad([x, y, bottom], [u, v, bottom], [u, v, top], [x, y, top], colour, shade);
    }
    function box(ring, bottom, top, colour, cap = colour) {
        face(ring, top, cap);
        for (const [a, b] of edges(ring))
            side(a, b, bottom, top, colour);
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
        for (const [a, b] of boundary)
            side(a, b, bottom, top, colour);
    }
    function tree(x, y, size, z = 0) {
        const sides = 8, trunk = size * 0.09;
        box(rectangle(x - trunk, y - trunk, x + trunk, y + trunk), z, z + size * 0.34, [128, 98, 70]);
        const ring = (r) => Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * 2 * Math.PI) * r, y + Math.sin((i / sides) * 2 * Math.PI) * r]);
        const crown = [[size * 0.34, size * 0.24, z + size * 0.3, z + size * 0.7, [112, 160, 92]], [size * 0.24, size * 0.04, z + size * 0.7, z + size, [132, 178, 104]]];
        for (const [r0, r1, z0, z1, colour] of crown) {
            const lower = ring(r0), upper = ring(r1);
            for (let i = 0; i < sides; i++) {
                const j = (i + 1) % sides;
                quad(atHeight(lower[i], z0), atHeight(lower[j], z0), atHeight(upper[j], z1), atHeight(upper[i], z1), colour, 0.78 + 0.2 * Math.cos(((i + 0.5) / sides) * 2 * Math.PI + 2.4));
            }
            // The previous mesh supplied four canopy points with unset colour channels at this cap.
            face([upper[0], upper[1], upper[2], upper[3]], z1, [NaN, NaN, NaN]);
        }
    }
    return { vertex, quad, face, side, box, plate, tree };
}
const isCore = (floor) => new Set(floor.cores.map((core) => core.id));
const exterior = (wall, cores) => wall.rooms.length === 1 && !cores.has(wall.rooms[0]);
/** The solid storey: slab, walls, columns and cores, then the roof after `openCount`. With `open`, the outer walls of rooms are left out for the glass. */
export function floorMesh(floor, open = false) {
    const vertices = [];
    const { face, side, box, plate } = surface(vertices);
    const { z, slab, height } = floor;
    plate([...floor.outline, ...floor.slabOpenings.map((ring) => [...ring].reverse())], z - slab, z, SLAB);
    const doors = new Map(floor.doors.map((door) => [door.id, door]));
    const cores = isCore(floor);
    for (const wall of floor.walls) {
        if (open && exterior(wall, cores))
            continue;
        const axis = wall.from[0] === wall.to[0] ? 1 : 0;
        const lo = Math.min(wall.from[axis], wall.to[axis]), hi = Math.max(wall.from[axis], wall.to[axis]);
        const across = wall.from[axis === 0 ? 1 : 0], half = wall.thickness / 2;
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
            if (opening)
                face(ring, z + opening, colour);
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
    roofPieces(floor, { face, side });
    return { vertices: new Float32Array(vertices), openCount };
}
function roofPieces(floor, { face, side }) {
    const { z, slab, height } = floor;
    const roofEdges = new Map();
    for (const ring of floor.roof) {
        face(ring, z + height, ROOF);
        face(ring, z + height - slab, ROOF);
        for (const [a, b] of edges(ring)) {
            const key = [a.join(","), b.join(",")].sort().join("/");
            if (!roofEdges.delete(key))
                roofEdges.set(key, [a, b]);
        }
    }
    for (const [a, b] of roofEdges.values())
        side(a, b, z + height - slab, z + height, ROOF);
    return roofEdges;
}
/** The roof of a storey with a thin parapet round its open edges. */
export function roofMesh(floor) {
    const vertices = [];
    const pieces = surface(vertices);
    const roofEdges = roofPieces(floor, pieces);
    const top = floor.z + floor.height;
    for (const [a, b] of roofEdges.values()) {
        const along = a[0] === b[0] ? 1 : 0;
        const lo = Math.min(a[along], b[along]) - 0.15, hi = Math.max(a[along], b[along]) + 0.15;
        const across = a[along === 0 ? 1 : 0];
        pieces.box(along ? rectangle(across - 0.15, lo, across + 0.15, hi) : rectangle(lo, across - 0.15, hi, across + 0.15), top, top + 0.55, [236, 234, 228], [248, 246, 240]);
    }
    return new Float32Array(vertices);
}
/** Curtain wall: glass panes, with mullions and a head rail in a dark frame, along every outer wall of a room (not the concrete cores). */
export function glassMesh(floor) {
    const glass = [], frame = [];
    const g = surface(glass), f = surface(frame);
    const cores = isCore(floor);
    const doors = new Map(floor.doors.map((door) => [door.id, door]));
    const { z } = floor;
    for (const wall of floor.walls) {
        if (!exterior(wall, cores))
            continue;
        const axis = wall.from[0] === wall.to[0] ? 1 : 0;
        const lo = Math.min(wall.from[axis], wall.to[axis]), hi = Math.max(wall.from[axis], wall.to[axis]);
        const across = wall.from[axis === 0 ? 1 : 0];
        const top = z + wall.height;
        const gaps = wall.openings.map((id) => doors.get(id)).map((door) => [Math.max(lo, door.at[axis] - door.width / 2), Math.min(hi, door.at[axis] + door.width / 2), z + door.height])
            .sort((p, q) => p[0] - q[0]);
        const pane = (s, e, bottom) => {
            if (e - s < 0.05)
                return;
            const [a, b] = [axis ? [across, s] : [s, across], axis ? [across, e] : [e, across]];
            g.side(a, b, bottom, top, GLASS);
        };
        let cursor = lo;
        for (const [s, e, head] of gaps) {
            pane(cursor, s, z);
            pane(s, e, head);
            cursor = e;
        }
        pane(cursor, hi, z);
        const count = Math.max(1, Math.round((hi - lo) / 2.4));
        for (let i = 0; i <= count; i++) {
            const s = lo + ((hi - lo) * i) / count;
            if (gaps.some(([a, b, head]) => s > a - 0.05 && s < b + 0.05 && head - z < 4))
                continue;
            const ring = axis ? rectangle(across - 0.08, s - 0.07, across + 0.08, s + 0.07) : rectangle(s - 0.07, across - 0.08, s + 0.07, across + 0.08);
            f.box(ring, z, top, FRAME);
        }
        const rail = axis ? rectangle(across - 0.1, lo - 0.08, across + 0.1, hi + 0.08) : rectangle(lo - 0.08, across - 0.1, hi + 0.08, across + 0.1);
        f.box(rail, top - 0.28, top, FRAME);
        f.box(axis ? rectangle(across - 0.1, lo - 0.08, across + 0.1, hi + 0.08) : rectangle(lo - 0.08, across - 0.1, hi + 0.08, across + 0.1), z, z + 0.12, FRAME);
    }
    return { glass: new Float32Array(glass), frame: new Float32Array(frame) };
}
/** Floor colours by room, low blocks for the facilities, stair ramps, and the accent line round the floor that is cut to. */
export function roomMesh(floor) {
    const vertices = [];
    const { face, quad, box } = surface(vertices);
    const z = floor.z + 0.03;
    for (const room of floor.rooms) {
        const [x, y, u, v] = bounds(room.polygon);
        const colour = ROOM[room.kind] ?? ROOM.corridor;
        face(rectangle(x, y, u, v), z, colour);
        const block = BLOCKS[room.kind];
        if (block) {
            const [paint, height, inset] = block;
            box(rectangle(x + inset + 0.3, y + inset + 0.3, u - inset - 0.3, v - inset - 0.3), z, z + height, paint, paint.map((c) => Math.min(255, c + 18)));
        }
        if (room.kind === "stair") {
            const run = floor.height - floor.slab - 0.6;
            quad([x + 1.5, y + 1.2, z], [u - 1.5, y + 1.2, z], [u - 1.5, v - 1.2, z + run], [x + 1.5, v - 1.2, z + run], [150, 154, 142], 0.95);
        }
    }
    return new Float32Array(vertices);
}
/** Which of these screen points (x, y, depth) lie behind a triangle of the meshes, more than `near` closer to the viewer. */
export function covered(points, meshes, project, near) {
    const hidden = points.map(() => false);
    for (const vertices of meshes)
        for (let i = 0; i < vertices.length; i += 18) {
            const [ax, ay, ad] = project([vertices[i], vertices[i + 1], vertices[i + 2]]);
            const [bx, by, bd] = project([vertices[i + 6], vertices[i + 7], vertices[i + 8]]);
            const [cx, cy, cd] = project([vertices[i + 12], vertices[i + 13], vertices[i + 14]]);
            const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
            if (!area)
                continue;
            const left = Math.min(ax, bx, cx), right = Math.max(ax, bx, cx), top = Math.min(ay, by, cy), bottom = Math.max(ay, by, cy);
            for (let j = 0; j < points.length; j++) {
                const [x, y, depth] = points[j];
                if (hidden[j] || x < left || x > right || y < top || y > bottom)
                    continue;
                const s = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area, t = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area;
                if (s >= 0 && t >= 0 && s + t <= 1 && s * ad + t * bd + (1 - s - t) * cd < depth - near)
                    hidden[j] = true;
            }
        }
    return hidden;
}
/** An accent line round the slab edge of the floor that is cut to. */
export function edgeMesh(floor) {
    const vertices = [];
    const { box } = surface(vertices);
    const top = floor.z + 0.05;
    for (const ring of floor.outline)
        for (const [a, b] of edges(ring)) {
            const along = a[0] === b[0] ? 1 : 0;
            const lo = Math.min(a[along], b[along]) - 0.3, hi = Math.max(a[along], b[along]) + 0.3;
            const across = a[along === 0 ? 1 : 0];
            box(along ? rectangle(across - 0.3, lo, across + 0.3, hi) : rectangle(lo, across - 0.3, hi, across + 0.3), floor.z - 0.28, top + 0.25, ACCENT);
        }
    return new Float32Array(vertices);
}
/** A storey drawn as a shell, for the floors above the cut: its slab, and lines round the slab, the head of the walls and up every corner. */
export function shellMesh(floor) {
    const slab = [], lines = [];
    const { z, height } = floor;
    surface(slab).plate([...floor.outline, ...floor.slabOpenings.map((ring) => [...ring].reverse())], z - floor.slab, z, SHELL);
    const { box } = surface(lines);
    for (const ring of floor.outline)
        for (const [a, b] of edges(ring)) {
            const along = a[0] === b[0] ? 1 : 0;
            const lo = Math.min(a[along], b[along]) - 0.12, hi = Math.max(a[along], b[along]) + 0.12;
            const across = a[along === 0 ? 1 : 0];
            const rail = along ? rectangle(across - 0.12, lo, across + 0.12, hi) : rectangle(lo, across - 0.12, hi, across + 0.12);
            box(rail, z - floor.slab, z, SHELL_EDGE);
            box(rail, z + height - floor.slab - 0.2, z + height - floor.slab, SHELL_EDGE);
            box(rectangle(a[0] - 0.14, a[1] - 0.14, a[0] + 0.14, a[1] + 0.14), z, z + height - floor.slab, SHELL_EDGE);
        }
    return { slab: new Float32Array(slab), lines: new Float32Array(lines) };
}
function random(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** The ground the building stands on, like an architect's model: a base, lawns, the garden and courtyard, the forecourt, paths, a drop-off road and trees. */
export function siteMesh(building) {
    const ground = building.floors[0];
    const [x, y, u, v] = bounds(ground.outline.flat());
    const grid = building.grid;
    const site = [x - 5 * grid, y - 5 * grid, u + 5 * grid, v + 12 * grid];
    const vertices = [];
    const { face, box, tree } = surface(vertices);
    const [sx, sy, su, sv] = site;
    box(rectangle(sx, sy, su, sv), -1.6, -0.02, BASE, LAWN);
    const cells = new Set(ground.rooms.flatMap((room) => {
        const [a, b, c, d] = bounds(room.polygon);
        return Array.from({ length: Math.round((c - a) / grid) * Math.round((d - b) / grid) }, (_, i) => `${Math.round(a / grid) + (i % Math.round((c - a) / grid))},${Math.round(b / grid) + Math.floor(i / Math.round((c - a) / grid))}`);
    }));
    const paint = (ring, level, colour) => face(ring, level, colour);
    const near = (px, py, margin) => {
        for (let i = Math.floor(px / grid) - margin; i <= Math.floor(px / grid) + margin; i++)
            for (let j = Math.floor(py / grid) - margin; j <= Math.floor(py / grid) + margin; j++)
                if (cells.has(`${i},${j}`))
                    return true;
        return false;
    };
    const plaza = ground.grounds.filter((item) => item.kind === "plaza").map((item) => bounds(item.polygon));
    const [px, , pu, pv] = [Math.min(...plaza.map((r) => r[0])), 0, Math.max(...plaza.map((r) => r[2])), Math.max(...plaza.map((r) => r[3]))];
    const cx = (px + pu) / 2;
    // road and drop-off south of the forecourt, and the path that joins them
    const road = [sx, pv + 2.2 * grid, su, pv + 3.4 * grid];
    paint(rectangle(...road), 0.02, [92, 96, 98]);
    paint(rectangle(sx, road[1] - 0.5, su, road[1]), 0.04, [226, 224, 214]);
    paint(rectangle(sx, road[3], su, road[3] + 0.5), 0.04, [226, 224, 214]);
    paint(rectangle(cx - 1.1 * grid, pv, cx + 1.1 * grid, road[1] - 0.5), 0.03, [226, 220, 204]);
    paint(rectangle(cx - 2.4 * grid, road[1] - 2.6, cx + 2.4 * grid, road[1] - 0.5), 0.03, [226, 220, 204]);
    paint(rectangle(cx - 4 * grid, road[1] + 0.6, cx + 4 * grid, road[1] + 3.0), 0.05, [108, 112, 116]);
    // paths out of the ends of the wings and the halls
    for (const door of ground.doors) {
        if (!/(corridor|golden|samurai\/corridor):outside|golden\/3:outside/.test(door.id))
            continue;
        const room = ground.rooms.find((item) => item.id === door.rooms[0]);
        const [a, b, c, d] = bounds(room.polygon);
        const west = door.at[0] <= a + 0.1, east = door.at[0] >= c - 0.1, north = door.at[1] <= b + 0.1;
        const half = Math.min(door.width, 4.8) / 2 + 0.4;
        const run = 13;
        if (west || east)
            paint(rectangle(west ? door.at[0] - run : door.at[0], door.at[1] - half, west ? door.at[0] : door.at[0] + run, door.at[1] + half), 0.03, [226, 220, 204]);
        else
            paint(rectangle(door.at[0] - half, north ? door.at[1] - run : door.at[1], door.at[0] + half, north ? door.at[1] : door.at[1] + run), 0.03, [226, 220, 204]);
    }
    for (const item of ground.grounds) {
        const [a, b, c, d] = bounds(item.polygon);
        if (item.kind === "garden") {
            paint(rectangle(a, b, c, d), 0.05, [140, 184, 104]);
            paint(rectangle((a + c) / 2 - 1.2, b, (a + c) / 2 + 1.2, d), 0.07, [230, 222, 200]);
            paint(rectangle(a, (b + d) / 2 - 1.2, c, (b + d) / 2 + 1.2), 0.07, [230, 222, 200]);
        }
        else if (item.kind === "court") {
            paint(rectangle(a, b, c, d), 0.05, [218, 214, 196]);
            paint(rectangle(a + 2, b + 2, c - 2, d - 2), 0.07, [150, 190, 112]);
        }
        else
            paint(rectangle(a, b, c, d), 0.05, [226, 220, 204]);
    }
    const next = random(7);
    for (const item of ground.grounds) {
        if (item.kind === "plaza")
            continue;
        const [a, b, c, d] = bounds(item.polygon);
        const nx = item.kind === "garden" ? 4 : 2, ny = item.kind === "garden" ? 3 : 2;
        for (let i = 0; i < nx; i++)
            for (let j = 0; j < ny; j++) {
                if (item.kind === "garden" && (i === 1 || i === 2) && j === 1)
                    continue;
                tree(a + ((i + 0.5) * (c - a)) / nx + (next() - 0.5) * 3, b + ((j + 0.5) * (d - b)) / ny + (next() - 0.5) * 3, 7 + next() * 3, 0.06);
            }
    }
    const lawnTrees = [];
    for (let i = 0; i < 160 && lawnTrees.length < 70; i++) {
        const tx = sx + 4 + next() * (su - sx - 8), ty = sy + 4 + next() * (sv - sy - 8);
        if (near(tx, ty, 2) || (ty > pv - 2 && ty < road[3] + 6) || (Math.abs(tx - cx) < 3 * grid && ty > pv - 2))
            continue;
        lawnTrees.push([tx, ty]);
    }
    for (const [tx, ty] of lawnTrees)
        tree(tx, ty, 8 + next() * 5);
    // the ground shadow, low in the north-west
    const shade = [];
    const shadow = surface(shade);
    for (const floor of building.floors) {
        const reach = floor.z + floor.height;
        for (const ring of floor.roof) {
            const [a, b, c, d] = bounds(ring);
            shadow.face(rectangle(a + reach * 0.45, b + reach * 0.6, c + reach * 0.45, d + reach * 0.6), 0.015, [150, 178, 108]);
        }
    }
    return { opaque: new Float32Array(vertices), shadow: new Float32Array(shade), site };
}
