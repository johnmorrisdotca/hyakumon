// Turns a screenshot (an 8-bit RGB or RGBA PNG) into a small palette PNG, with no dependencies.
// The pictures are flat colour and type, so a palette of 64 or so shows no banding, and the file is a fraction of the size.
import { deflateSync, inflateSync } from "node:zlib";

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

/** Pixels of an 8-bit, non-interlaced RGB or RGBA PNG, as { width, height, rgb } (three bytes a pixel). */
export function decodePng(file) {
  let at = 8, width = 0, height = 0, channels = 0;
  const parts = [];
  while (at < file.length) {
    const length = file.readUInt32BE(at), type = file.toString("latin1", at + 4, at + 8), body = file.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0 || ![2, 6].includes(body[9])) throw new Error("only 8-bit RGB or RGBA PNG files that are not interlaced");
      channels = body[9] === 6 ? 4 : 3;
    } else if (type === "IDAT") parts.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = width * channels, pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), row = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? pixels[row + x - channels] : 0, up = y ? pixels[row - stride + x] : 0, upLeft = y && x >= channels ? pixels[row - stride + x - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft, pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      pixels[row + x] = (line[x] + predicted) & 255;
    }
  }
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) pixels.copy(rgb, i * 3, i * channels, i * channels + 3);
  return { width, height, rgb };
}

/** A palette of at most `size` colours. The colours that fill much of the picture are kept exactly; the rest are found by median cut. */
function palette(rgb, size) {
  const counts = new Map();
  for (let i = 0; i < rgb.length; i += 3) {
    const key = (rgb[i] << 16) | (rgb[i + 1] << 8) | rgb[i + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const total = rgb.length / 3;
  const colours = [...counts].map(([key, count]) => ({ c: [key >> 16, (key >> 8) & 255, key & 255], count }));
  const fixed = colours.filter((x) => x.count > total * 0.004).sort((a, b) => b.count - a.count).slice(0, Math.floor(size / 3));
  let boxes = [colours.filter((x) => !fixed.includes(x))].filter((box) => box.length);
  const spread = (box) => [0, 1, 2].map((k) => Math.max(...box.map((x) => x.c[k])) - Math.min(...box.map((x) => x.c[k])));
  while (boxes.length + fixed.length < size) {
    const [box] = boxes.filter((b) => b.length > 1).sort((a, b) => b.reduce((n, x) => n + x.count, 0) * Math.max(...spread(b)) - a.reduce((n, x) => n + x.count, 0) * Math.max(...spread(a)));
    if (!box) break;
    const s = spread(box), k = s.indexOf(Math.max(...s));
    box.sort((a, b) => a.c[k] - b.c[k]);
    const half = box.reduce((n, x) => n + x.count, 0) / 2;
    let run = 0, cut = 0;
    while (cut < box.length - 1 && run + box[cut].count < half) run += box[cut++].count;
    cut = Math.min(box.length - 1, cut + 1);
    boxes = boxes.filter((b) => b !== box).concat([box.slice(0, cut), box.slice(cut)]);
  }
  const mean = (box) => {
    const n = box.reduce((sum, x) => sum + x.count, 0);
    return [0, 1, 2].map((k) => Math.round(box.reduce((sum, x) => sum + x.c[k] * x.count, 0) / n));
  };
  return [...fixed.map((x) => x.c), ...boxes.map(mean)];
}

/** An 8-bit RGB or RGBA PNG file, as a palette PNG file of at most `size` colours. */
export function toPalettePng(file, size = 64) {
  const { width, height, rgb } = decodePng(file);
  const colours = palette(rgb, size);
  const nearest = new Map();
  const index = Buffer.alloc(width * (height) + height);
  for (let y = 0, i = 0; y < height; y++) {
    index[y * (width + 1)] = 0;
    for (let x = 0; x < width; x++, i += 3) {
      const key = (rgb[i] << 16) | (rgb[i + 1] << 8) | rgb[i + 2];
      let found = nearest.get(key);
      if (found === undefined) {
        let best = Infinity;
        colours.forEach((c, n) => {
          const d = (c[0] - rgb[i]) ** 2 * 0.3 + (c[1] - rgb[i + 1]) ** 2 * 0.59 + (c[2] - rgb[i + 2]) ** 2 * 0.11;
          if (d < best) [best, found] = [d, n];
        });
        nearest.set(key, found);
      }
      index[y * (width + 1) + 1 + x] = found;
    }
  }
  // each row takes whichever of the filters none, sub and up leaves the smallest numbers
  const lines = [];
  for (let y = 0; y < height; y++) {
    const row = index.subarray(y * (width + 1) + 1, (y + 1) * (width + 1)), above = y ? index.subarray((y - 1) * (width + 1) + 1, y * (width + 1)) : Buffer.alloc(width);
    const options = [row, Buffer.from(row.map((v, x) => (v - (x ? row[x - 1] : 0)) & 255)), Buffer.from(row.map((v, x) => (v - above[x]) & 255))];
    const weight = (b) => b.reduce((n, v) => n + (v < 128 ? v : 256 - v), 0);
    const best = options.map(weight).indexOf(Math.min(...options.map(weight)));
    lines.push(Buffer.from([best]), options[best]);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from(colours.flat())),
    chunk("IDAT", deflateSync(Buffer.concat(lines), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
