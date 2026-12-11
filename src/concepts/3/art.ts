// Everything drawn for the Lantern Road is made here, as SVG paths: cedars, ridges, the gate, the lantern's wooden frame.
// Nothing is traced or copied from a print; each shape is a few curves, and the cedars and ridges come from a seeded number.

const rng = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

/** A cedar's outline in a 300 by 800 box: drooping boughs, tier under tier, each a little different, on a thin trunk. */
export function cedarPath(seed: number, w = 300, h = 800) {
  const r = rng(seed * 7919 + 13);
  const cx = w / 2;
  const tiers = 11 + Math.floor(r() * 4);
  const crown = h * 0.84;
  const side = (sign: number) => {
    const points: { c: [number, number]; p: [number, number] }[] = [];
    for (let t = 0; t < tiers; t++) {
      const y = 4 + Math.pow(t / tiers, 1.1) * crown;
      const half = (9 + ((t + 1) / tiers) * w * 0.4) * (0.72 + r() * 0.46);
      const tip = y + (crown / tiers) * (1 + r() * 0.5);
      const back = half * (0.26 + r() * 0.2);
      points.push({ c: [cx + sign * half * 0.42, y - 3], p: [cx + sign * half, tip] }, { c: [cx + sign * half * 0.5, tip - (9 + r() * 9)], p: [cx + sign * back, tip + 3 + r() * 9] });
    }
    return points;
  };
  const left = side(-1), right = side(1);
  const f = (n: number) => n.toFixed(1);
  let d = `M${cx} 0`;
  for (const s of left) d += `Q${f(s.c[0])} ${f(s.c[1])} ${f(s.p[0])} ${f(s.p[1])}`;
  d += `L${cx - 5} ${f(crown + 20)}L${cx - 8} ${h}L${cx + 8} ${h}L${cx + 5} ${f(crown + 20)}L${f(right.at(-1)!.p[0])} ${f(right.at(-1)!.p[1])}`;
  for (let i = right.length - 1; i >= 0; i--) {
    const to: [number, number] = i > 0 ? right[i - 1]!.p : [cx, 0];
    d += `Q${f(right[i]!.c[0])} ${f(right[i]!.c[1])} ${f(to[0])} ${f(to[1])}`;
  }
  return d + "Z";
}

const cedars = new Map<number, string>();
/** A cedar as a background image, dark at the top and a little paler toward the ground, where the haze lies. */
export function cedarImage(variant: number) {
  if (!cedars.has(variant)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 800" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060e1a"/><stop offset=".7" stop-color="#0b1a2e"/><stop offset="1" stop-color="#1a3049"/></linearGradient></defs><path fill="url(#g)" d="${cedarPath(variant)}"/></svg>`;
    cedars.set(variant, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return cedars.get(variant)!;
}

/** A line of hills from left to right, as a closed path down to the bottom of its box. */
export function ridgePath(seed: number, width: number, bottom: number, base: number, rise: number, steps: number) {
  const r = rng(seed);
  const pts = Array.from({ length: steps + 1 }, (_, i): [number, number] => [(i / steps) * width, base - rise * (0.25 + 0.75 * r()) * (0.6 + 0.4 * Math.sin(i * 1.7 + seed))]);
  let d = `M0 ${bottom}L0 ${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) d += `Q${pts[i]![0].toFixed(1)} ${pts[i]![1].toFixed(1)} ${((pts[i]![0] + pts[i + 1]![0]) / 2).toFixed(1)} ${((pts[i]![1] + pts[i + 1]![1]) / 2).toFixed(1)}`;
  return d + `L${width} ${pts.at(-1)![1].toFixed(1)}L${width} ${bottom}Z`;
}

const grad = (id: string, stops: [number, string, number?][]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;

/** The far hills behind the road: a pale peak and three ridges, each graded paler toward its foot. */
export const rangeSvg = () =>
  `<defs>${grad("rp", [[0, "#9fb4bf"], [0.35, "#7391a8"], [1, "#8ea7b3"]])}${grad("r1", [[0, "#587b98"], [1, "#93abb5"]])}${grad("r2", [[0, "#33567a"], [1, "#6f8ea3"]])}${grad("r3", [[0, "#1c3655"], [1, "#4d6d88"]])}</defs>
  <path fill="url(#rp)" d="M900 400C1100 352 1232 236 1306 132Q1338 96 1370 132C1444 236 1580 352 1790 400Z"/>
  <path fill="url(#r1)" d="${ridgePath(5, 2400, 400, 318, 90, 14)}"/>
  <path fill="url(#r2)" d="${ridgePath(11, 2400, 400, 356, 70, 18)}"/>
  <path fill="url(#r3)" d="${ridgePath(23, 2400, 400, 384, 44, 22)}"/>`;

/** A shrine gate in an 840 by 580 box: curved top beam, tie beam with wedges, leaning pillars on stone feet. */
export const toriiSvg = (id = "t") =>
  `<defs>${grad(id + "v", [[0, "#7f2a20"], [0.3, "#a84030"], [0.75, "#9a3628"], [1, "#5f2019"]])}${grad(id + "k", [[0, "#0f0c0b"], [1, "#2a1c18"]])}</defs>
  <g stroke="#140f0d" stroke-width="1.2" stroke-linejoin="round">
    <path fill="url(#${id}v)" d="M156 104L190 104L176 556L134 556Z"/><path fill="url(#${id}v)" d="M650 104L684 104L706 556L664 556Z"/>
    <path fill="#1a1c22" d="M124 548Q155 538 186 548L190 580L120 580Z"/><path fill="#1a1c22" d="M654 548Q685 538 716 548L720 580L650 580Z"/>
    <path fill="url(#${id}v)" d="M92 178L748 178L748 204L92 204Z"/>
    <path fill="#1c1512" d="M196 172L214 176L214 206L196 210Z"/><path fill="#1c1512" d="M644 172L626 176L626 206L644 210Z"/>
    <path fill="url(#${id}v)" d="M44 74Q420 104 796 74L788 98Q420 124 52 98Z"/>
    <path fill="url(#${id}k)" d="M14 34Q420 80 826 34L816 62Q420 100 24 62Z"/>
  </g>
  <path fill="none" stroke="#c9644e" stroke-width=".8" opacity=".55" d="M160 108L140 552M654 108L668 552M94 180L746 180M48 77Q420 107 792 77"/>`;

/** The wooden frame of a standing paper lantern, in a 200 by 340 box. The paper is the page's own element, under it. */
export const FRAME = `<svg class="frame" viewBox="0 0 200 340" aria-hidden="true">
  <path d="M56 25C58 4 142 4 144 25" fill="none" stroke="#15100c" stroke-width="3.2"/><path d="M57.5 24C60 7.5 140 7.5 142.5 24" fill="none" stroke="#4d3a29" stroke-width=".6"/>
  <g fill="#15100c">
    <rect x="4" y="23" width="192" height="7" rx="1"/><rect x="11" y="15" width="7" height="323"/><rect x="182" y="15" width="7" height="323"/>
    <rect x="4" y="232" width="192" height="6" rx="1"/><rect x="18" y="238" width="164" height="22" fill="#1e1711"/><rect x="7" y="260" width="186" height="5"/>
    <rect x="18" y="302" width="164" height="4"/><rect x="5" y="334" width="19" height="5" rx="1"/><rect x="176" y="334" width="19" height="5" rx="1"/>
    <rect x="18" y="44" width="164" height="1.6"/><rect x="18" y="217" width="164" height="1.6"/>
  </g>
  <path fill="none" stroke="#4d3a29" stroke-width=".6" d="M4.5 23.5H195.5M18.4 30V232M181.6 30V232M4.5 232.5H195.5M18 249H182M7.5 260.5H192.5M18 302.5H182"/>
  <circle cx="100" cy="249" r="2.2" fill="#7a5d39"/>
  <g fill="#5a4530"><circle cx="14.5" cy="26.5" r="1"/><circle cx="185.5" cy="26.5" r="1"/><circle cx="14.5" cy="235" r="1"/><circle cx="185.5" cy="235" r="1"/></g>
</svg>`;

/** A lantern's inside: the lit paper with a place for the crest and the favourite seal, then the frame over it. */
export const lanternHtml = () => `<div class="paper"><div class="crest"></div><i class="mark" lang="ja">紋</i></div>${FRAME}`;

/** The entrance picture, in a 1600 by 900 box with the horizon at 560: hills, cedars, the road, its lanterns and a far gate. */
export function sceneSvg() {
  const r = rng(77);
  const tree = (x: number, base: number, height: number, fill: string, seed: number) => {
    const s = height / 800;
    return `<path fill="${fill}" transform="translate(${(x - 150 * s).toFixed(1)} ${(base - height).toFixed(1)}) scale(${s.toFixed(3)})" d="${cedarPath(seed)}"/>`;
  };
  let far = "", mid = "", near = "", lamps = "", joints = "";
  for (let i = 0; i < 26; i++) {
    const x = 60 + i * 60 + r() * 30;
    if (Math.abs(x - 800) > 70) far += tree(x, 574 + r() * 8, 70 + r() * 70, "#3f5f7e", i + 3);
  }
  for (const x of [380, 470, 560, 640, 690, 915, 965, 1040, 1130, 1250]) mid += tree(x, 618 + r() * 30, 230 + r() * 150, "#16304d", Math.round(x));
  for (const [x, h] of [[70, 860], [230, 640], [1420, 700], [1560, 900]] as const) near += tree(x, 905, h, "url(#sn)", Math.round(x + h));
  for (let k = 7; k >= 1; k--) {
    const t = 1 / (k * 0.6 + 0.75);
    for (const sign of [-1, 1]) {
      const x = 800 + sign * (150 * t + 9), base = 566 + 300 * t, s = 96 * t;
      lamps += `<circle cx="${x.toFixed(1)}" cy="${(base - s * 0.72).toFixed(1)}" r="${(s * 0.9).toFixed(1)}" fill="url(#sg)"/><path stroke="#120d0a" stroke-width="${(s * 0.035).toFixed(2)}" d="M${(x - s * 0.2).toFixed(1)} ${base.toFixed(1)}V${(base - s).toFixed(1)}M${(x + s * 0.2).toFixed(1)} ${base.toFixed(1)}V${(base - s).toFixed(1)}"/><rect x="${(x - s * 0.22).toFixed(1)}" y="${(base - s).toFixed(1)}" width="${(s * 0.44).toFixed(1)}" height="${(s * 0.56).toFixed(1)}" fill="#f4d894" stroke="#120d0a" stroke-width="${(s * 0.03).toFixed(2)}"/>`;
    }
  }
  for (let k = 1; k < 16; k++) {
    const t = 1 / (k * 0.42 + 1), y = 566 + 334 * t, half = 6 + 154 * t;
    joints += `M${(800 - half).toFixed(1)} ${y.toFixed(1)}H${(800 + half).toFixed(1)}`;
  }
  return `<defs>
    ${grad("sp", [[0, "#a6b9c2"], [0.4, "#7896ab"], [1, "#93abb6"]])}${grad("s1", [[0, "#587b98"], [1, "#97aeb7"]])}${grad("s2", [[0, "#2f5275"], [1, "#6f8ea3"]])}${grad("s3", [[0, "#183252"], [1, "#48688a"]])}
    ${grad("sf", [[0, "#587590"], [0.16, "#1a2f49"], [1, "#081320"]])}${grad("sr", [[0, "#9db0bb"], [0.3, "#6f89a2"], [1, "#4a627c"]])}${grad("sn", [[0, "#050c17"], [1, "#0b1829"]])}
    ${grad("sm", [[0, "#c9d0c4", 0], [0.5, "#c9d0c4", 0.55], [1, "#c9d0c4", 0]])}
    <radialGradient id="sg"><stop offset="0" stop-color="#ffd98e" stop-opacity=".6"/><stop offset="1" stop-color="#ffd98e" stop-opacity="0"/></radialGradient>
  </defs>
  <path fill="url(#sp)" d="M560 560C790 500 930 380 1004 286Q1034 254 1064 286C1140 380 1290 500 1520 560Z"/>
  <path fill="url(#s1)" d="${ridgePath(5, 1600, 600, 486, 96, 12)}"/>
  <path fill="url(#s2)" d="${ridgePath(11, 1600, 600, 528, 70, 15)}"/>
  <path fill="url(#s3)" d="${ridgePath(23, 1600, 600, 558, 40, 18)}"/>
  <rect y="560" width="1600" height="340" fill="url(#sf)"/>
  ${far}<rect y="528" width="1600" height="70" fill="url(#sm)"/>${mid}
  <path fill="url(#sr)" d="M794 566L806 566L960 900L640 900Z"/><path fill="none" stroke="#17273b" stroke-width="1" opacity=".55" d="${joints}"/>
  <path fill="none" stroke="#101c2c" stroke-width="1.4" d="M794 566L640 900M806 566L960 900"/>
  <g transform="translate(748 484) scale(.124)">${toriiSvg("s")}</g>
  ${lamps}${near}`;
}
