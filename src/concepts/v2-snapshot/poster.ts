// A crest's own exhibition poster, in the manner of the entrance, and "take a photo": three files a visitor can save.
// Images are drawn on a canvas in the browser from the package's own SVG. Nothing is sent anywhere.
import { CDN, Player, bi, esc, pad } from "./core.js";

import type { Catalogue, Settings } from "./core.js";

const GOTHIC = `"Helvetica Neue", Helvetica, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", Arial, sans-serif`;
const RED = "#d3281d", BLACK = "#141414", SHEET = "#f1eee7";
const framed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

/** How a name is set on the poster: one line up to three characters, then two lines, then three; the size follows. */
export function titleLines(name: string) {
  const chars = [...name];
  const count = chars.length <= 3 ? 1 : chars.length <= 8 ? 2 : 3;
  const per = Math.ceil(chars.length / count);
  return Array.from({ length: count }, (_, i) => chars.slice(i * per, (i + 1) * per).join("")).filter(Boolean);
}

export function mountPoster(root: HTMLElement, dialog: HTMLDialogElement, { cat, settings, onWall }: { cat: Catalogue; settings: Settings; onWall: (id: string) => void }) {
  const facts = (id: string) => {
    const family = cat.family[cat.familyOf[id]!]!;
    return { id, ...cat.name(id), family, chapter: cat.chapter[family.chapter]!, code: `${pad(family.no)}–${pad(family.crests.indexOf(id) + 1, 2)}` };
  };
  type Facts = ReturnType<typeof facts>;
  const svgOf = (id: string) => import(/* @vite-ignore */ `${CDN}crests/${id}.js`).then(({ default: svg }: { default: unknown }) => {
    if (typeof svg !== "string") throw new Error("The crest has no drawing");
    return svg;
  });
  const picture = (svg: string, color: string, size: number) =>
    new Promise<HTMLImageElement>((done, fail) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => fail(new Error("the crest could not be drawn"));
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(/currentColor/g, color).replace("<svg ", `<svg width="${size}" height="${size}" `));
    });
  const canvasOf = (w: number, h: number) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    return [canvas, canvas.getContext("2d")!] as const;
  };
  const text = (ctx: CanvasRenderingContext2D, string: string, x: number, y: number, font: string, color = BLACK, spacing = 0, align: CanvasTextAlign = "left") => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    if ("letterSpacing" in ctx) ctx.letterSpacing = spacing + "px";
    ctx.fillText(string, x, y);
  };

  // ----- the three files -----

  async function crestPng(f: Facts) {
    const [canvas, ctx] = canvasOf(2048, 2048);
    ctx.drawImage(await picture(await svgOf(f.id), BLACK, 2048), 0, 0, 2048, 2048);
    return canvas;
  }
  async function framedPng(f: Facts) {
    const [canvas, ctx] = canvasOf(2000, 2300);
    const wall = ctx.createLinearGradient(0, 0, 0, 2300);
    wall.addColorStop(0, "#fbfaf8");
    wall.addColorStop(1, "#e9e6e0");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 2000, 2300);
    ctx.shadowColor = "rgba(40,36,28,.28)";
    ctx.shadowBlur = 70;
    ctx.shadowOffsetY = 50;
    ctx.fillStyle = "#161616";
    ctx.fillRect(250, 210, 1500, 1500);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#fdfcfa";
    ctx.fillRect(276, 236, 1448, 1448);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fbfaf7";
    ctx.fillRect(426, 386, 1148, 1148);
    ctx.strokeStyle = "rgba(0,0,0,.1)";
    ctx.strokeRect(426, 386, 1148, 1148);
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || BLACK;
    ctx.drawImage(await picture(await svgOf(f.id), ink, 1000), 500, 460, 1000, 1000);
    ctx.fillStyle = BLACK;
    ctx.fillRect(250, 1860, 6, 250);
    text(ctx, f.code, 290, 1896, `500 30px ${GOTHIC}`, "rgba(20,20,20,.55)", 4);
    text(ctx, f.ja, 290, 1990, `700 76px ${GOTHIC}`, BLACK, 4);
    text(ctx, f.reading, 290, 2046, `400 30px ${GOTHIC}`, "rgba(20,20,20,.6)", 4);
    text(ctx, f.en, 290, 2104, `400 38px ${GOTHIC}`);
    text(ctx, "hyakumon.com", 1750, 2104, `700 28px ${GOTHIC}`, RED, 5, "right");
    return canvas;
  }
  async function posterPng(f: Facts) {
    const W = 2400, H = 1500, [canvas, ctx] = canvasOf(W, H);
    ctx.fillStyle = SHEET;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(20,20,20,.07)";
    for (let i = 0; i <= 12; i++) ctx.fillRect(66 + (i * (W - 132)) / 12, 0, 2, H);
    ctx.fillStyle = BLACK;
    ctx.fillRect(66, 104, W - 132, 5);
    text(ctx, f.family.ja, 66, 84, `700 26px ${GOTHIC}`, BLACK, 5);
    text(ctx, f.family.en.toUpperCase(), 66 + ctx.measureText(f.family.ja).width + 40, 84, `700 20px ${GOTHIC}`, BLACK, 5);
    text(ctx, `№ ${f.code}`, W - 66, 84, `700 20px ${GOTHIC}`, RED, 4, "right");
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(1640, 790, 570, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(await picture(await svgOf(f.id), "#fbf6ee", 980), 1150, 300, 980, 980);
    const lines = titleLines(f.ja);
    const size = Math.min(1120 / Math.max(...lines.map((l) => [...l].length)), 760 / lines.length / 0.98);
    ctx.globalCompositeOperation = "multiply";
    lines.forEach((line, i) => text(ctx, line, 54, 1150 - (lines.length - 1 - i) * size * 0.98, `800 ${size}px ${GOTHIC}`, BLACK, -size * 0.02));
    ctx.globalCompositeOperation = "source-over";
    text(ctx, f.reading, 66, 170, `700 34px ${GOTHIC}`, BLACK, 8);
    text(ctx, f.en, 66, 216, `400 28px ${GOTHIC}`);
    text(ctx, f.en.toUpperCase(), 70, 1218, `700 24px ${GOTHIC}`, BLACK, 12);
    ctx.fillStyle = BLACK;
    ctx.fillRect(66, 1290, 900, 5);
    ([[f.code, "NUMBER 番号"], [f.family.ja, `FAMILY ${f.family.en.toUpperCase()}`], [String(f.chapter.no), `WING ${f.chapter.ja}`]] as const).reduce((x, [big, small]) => {
      text(ctx, big, x, 1384, `800 70px ${GOTHIC}`, BLACK, -1);
      const w = ctx.measureText(big).width;
      text(ctx, small, x, 1426, `600 18px ${GOTHIC}`, BLACK, 3);
      return x + Math.max(w, ctx.measureText(small).width) + 70;
    }, 66);
    text(ctx, "hyakumon.com", W - 66, 1426, `700 24px ${GOTHIC}`, RED, 6, "right");
    text(ctx, "百紋", W - 66, 1384, `800 44px ${GOTHIC}`, BLACK, 4, "right");
    return canvas;
  }

  // ----- saving -----

  const say = (html: string) => (dialog.querySelector(".photo-said")!.innerHTML = html);
  function save(blob: Blob, name: string) {
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
    say(
      bi(`Saved as ${name}.`, `${name} を保存しました。`) +
        (framed ? `<br />` + bi("If nothing was saved, this preview blocks downloads. It works on hyakumon.com.", "保存されないときは、このプレビューでは保存できません。hyakumon.com でお試しください。") : ""),
    );
  }
  async function take(kind: string) {
    const f = facts(dialog.dataset.crest!);
    say(bi("Making the picture…", "画像を作っています…"));
    try {
      if (kind === "svg") return save(new Blob([await svgOf(f.id)], { type: "image/svg+xml" }), `${f.id}.svg`);
      const canvas = await (kind === "crest" ? crestPng(f) : dialog.dataset.mode === "poster" ? posterPng(f) : framedPng(f));
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (!blob) throw new Error("no image");
      save(blob, kind === "crest" ? `${f.id}.png` : `${f.id}-${dialog.dataset.mode === "poster" ? "poster" : "framed"}.png`);
    } catch {
      say(bi("Sorry, the picture could not be made here. Please try on hyakumon.com.", "すみません、ここでは画像を作れませんでした。hyakumon.com でお試しください。"));
    }
  }
  // ----- wallpapers: drawn on this device, at the size asked for, one at a time -----

  const SIZES: [string, string, string, () => [number, number]][] = [
    ["screen", "Fit this screen", "この画面に合わせる", () => [Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)]],
    ["iphone", "iPhone 1290 × 2796", "", () => [1290, 2796]],
    ["iphone-small", "iPhone 1179 × 2556", "", () => [1179, 2556]],
    ["android", "Android 1440 × 3120", "", () => [1440, 3120]],
    ["android-small", "Android 1080 × 2400", "", () => [1080, 2400]],
    ["desktop", "Desktop 2560 × 1440", "", () => [2560, 1440]],
    ["4k", "4K 3840 × 2160", "", () => [3840, 2160]],
    ["5k", "5K 5120 × 2880", "", () => [5120, 2880]],
  ];
  const STYLES = [["poster", "Poster", "ポスター"], ["paper", "Crest on paper", "紙に紋"], ["dark", "Dark", "黒地"]] as const;

  /** One wallpaper, at any size. On a phone the crest sits below the clock and above the home bar; on a desktop, clear of the menu bar and the Dock. */
  async function wallpaper(ctx: CanvasRenderingContext2D, w: number, h: number, style: string, f: Facts) {
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--ink").trim() || BLACK, paper = css.getPropertyValue("--paper").trim() || "#fbfaf7";
    const tall = h > w, u = Math.min(w, h);
    const svg = await svgOf(f.id);
    const lines = titleLines(f.ja), longest = Math.max(...lines.map((l) => [...l].length));
    if (style === "poster") {
      ctx.fillStyle = SHEET;
      ctx.fillRect(0, 0, w, h);
      const r = tall ? w * 0.4 : h * 0.33, cx = tall ? w / 2 : w * 0.68, cy = tall ? h * 0.55 : h * 0.49;
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      const size = r * 1.7;
      ctx.drawImage(await picture(svg, "#fbf6ee", Math.round(size)), cx - size / 2, cy - size / 2, size, size);
      ctx.globalCompositeOperation = "multiply";
      if (tall) {
        // the name under the sun, in the band between it and the home bar
        const px = Math.min((w * 0.84) / longest, (h * 0.86 - (cy + r)) / lines.length / 1.02, w * 0.2);
        lines.forEach((line, i) => text(ctx, line, w / 2, cy + r + px * (i + 0.98), `800 ${px}px ${GOTHIC}`, BLACK, 0, "center"));
      } else {
        const px = Math.min((w * 0.4) / longest, (h * 0.5) / lines.length);
        lines.forEach((line, i) => text(ctx, line, w * 0.06, h * 0.78 - (lines.length - 1 - i) * px * 0.98, `800 ${px}px ${GOTHIC}`, BLACK, 0));
      }
      ctx.globalCompositeOperation = "source-over";
      text(ctx, "hyakumon.com", tall ? w / 2 : w * 0.94, tall ? h * 0.895 : h * 0.86, `700 ${u * 0.017}px ${GOTHIC}`, RED, u * 0.004, tall ? "center" : "right");
      return;
    }
    const dark = style === "dark";
    ctx.fillStyle = dark ? "#151517" : paper;
    ctx.fillRect(0, 0, w, h);
    const size = tall ? w * 0.66 : h * 0.52, cx = w / 2, cy = tall ? h * 0.58 : h * 0.47;
    ctx.drawImage(await picture(svg, dark ? "#f3efe6" : ink, Math.round(size)), cx - size / 2, cy - size / 2, size, size);
    const tone = dark ? "rgba(243,239,230,.7)" : ink;
    text(ctx, f.ja, cx, cy + size / 2 + u * 0.075, `600 ${u * 0.036}px ${GOTHIC}`, tone, u * 0.008, "center");
    text(ctx, "hyakumon.com", cx, cy + size / 2 + u * 0.115, `600 ${u * 0.014}px ${GOTHIC}`, dark ? "rgba(243,239,230,.4)" : RED, u * 0.004, "center");
  }
  const chosen = () => {
    const [key, , , size] = SIZES.find((s) => s[0] === dialog.querySelector<HTMLSelectElement>(".wp-size")!.value)!;
    return { key, size: size(), style: dialog.querySelector<HTMLButtonElement>(".wp-styles [aria-pressed=true]")!.dataset.style! };
  };
  async function preview() {
    const { size: [w, h], style } = chosen();
    const k = Math.min(300 / w, 230 / h) * 2;
    const canvas = dialog.querySelector<HTMLCanvasElement>(".wp-preview")!;
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    canvas.style.width = canvas.width / 2 + "px";
    canvas.style.height = canvas.height / 2 + "px";
    dialog.querySelector(".wp-dims")!.textContent = `${w} × ${h}`;
    try {
      await wallpaper(canvas.getContext("2d")!, canvas.width, canvas.height, style, facts(dialog.dataset.crest!));
    } catch {
      /* the preview is only a preview */
    }
  }
  async function saveWallpaper() {
    const f = facts(dialog.dataset.crest!);
    const { key, size: [w, h], style } = chosen();
    say(bi("Preparing your wallpaper…", "壁紙を用意しています…"));
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)));
    const [canvas, ctx] = canvasOf(w, h);
    try {
      await wallpaper(ctx, w, h, style, f);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (!blob) throw new Error("no image");
      save(blob, `${f.id}-${key}.png`);
    } catch {
      say(bi("Sorry, the picture could not be made here. Please try on hyakumon.com.", "すみません、ここでは画像を作れませんでした。hyakumon.com でお試しください。"));
    }
    // give the memory back at once: a 5K canvas is large
    canvas.width = canvas.height = 0;
  }

  dialog.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target === dialog || event.target.closest(".photo-close")) return dialog.close();
    const choice = event.target.closest<HTMLButtonElement>("[data-kind]");
    if (choice?.dataset.kind) return take(choice.dataset.kind);
    const style = event.target.closest<HTMLButtonElement>("[data-style]");
    if (style) {
      for (const b of dialog.querySelectorAll("[data-style]")) b.setAttribute("aria-pressed", String(b === style));
      return preview();
    }
    if (event.target.closest(".wp-save")) saveWallpaper();
  });
  dialog.addEventListener("change", (event) => event.target instanceof HTMLSelectElement && event.target.matches(".wp-size") && preview());
  /** `mode` is "work" (the crest as it hangs, framed) or "poster". */
  function photo(id: string, mode: "poster" | "work") {
    const f = facts(id);
    dialog.dataset.crest = id;
    dialog.dataset.mode = mode;
    dialog.innerHTML = `<div class="photo">
      <header><h2><b lang="ja">写真を撮る</b><span>Take a photo</span></h2><p class="photo-of"><span lang="ja">${esc(f.ja)}</span> ${esc(f.en)}</p><button type="button" class="photo-close" aria-label="Close 閉じる">×</button></header>
      <div class="photo-files">
        <h3>${bi("Pictures", "画像")}</h3>
        <button type="button" data-kind="framed"><b>${mode === "poster" ? bi("The poster", "ポスター") : bi("Framed, as it hangs", "額に入ったまま")}</b><small>PNG · ${f.id}-${mode === "poster" ? "poster" : "framed"}.png</small></button>
        <button type="button" data-kind="crest"><b>${bi("The crest alone", "紋だけ")}</b><small>PNG · 2048 px · ${bi("clear background", "背景なし")} · ${f.id}.png</small></button>
        <button type="button" data-kind="svg"><b>${bi("The drawing file", "SVGファイル")}</b><small>SVG · ${f.id}.svg</small></button>
      </div>
      <div class="photo-wall">
        <h3>${bi("Wallpaper", "壁紙")}</h3>
        <div class="wp-stage"><canvas class="wp-preview"></canvas><small class="wp-dims"></small></div>
        <div class="wp-styles" role="group" aria-label="Style スタイル">${STYLES.map(([key, en, ja], i) => `<button type="button" data-style="${key}" aria-pressed="${i === 0}">${bi(en, ja)}</button>`).join("")}</div>
        <select class="wp-size" aria-label="Size 大きさ">${SIZES.map(([key, en, ja]) => `<option value="${key}">${en}${ja ? " " + ja : ""}</option>`).join("")}</select>
        <button type="button" class="wp-save">${bi("Save wallpaper", "壁紙を保存")}</button>
      </div>
      <p class="photo-said" role="status">${framed ? bi("Saving may be blocked in this preview. It works on hyakumon.com.", "このプレビューでは保存できないことがあります。hyakumon.com では保存できます。") : ""}</p>
    </div>`;
    dialog.showModal();
    preview();
  }

  // ----- the poster view -----

  let player: Player | null = null, back: (() => void) | undefined, current: string | null = null;
  function open(id: string, { label, onBack }: { label: string; onBack?: () => void }) {
    const f = facts(id);
    current = id;
    back = onBack;
    const lines = titleLines(f.ja);
    const longest = Math.max(...lines.map((l) => [...l].length));
    root.innerHTML = `<div class="poster crest-poster" style="--chars:${longest};--lines:${lines.length}">
      <p class="p-top"><span lang="ja">${esc(f.family.ja)}</span><span>${esc(f.family.en)}</span><span class="p-no">№ ${f.code}</span></p>
      <div class="sun"><div class="crest"></div></div>
      <h1 class="p-title"><span lang="ja">${lines.map(esc).join("<br />")}</span><small>${esc(f.en)}</small></h1>
      <p class="p-tag"><span lang="ja">${esc(f.reading)}</span><span>${esc(f.en)}</span></p>
      <dl class="p-figures">
        <div><dt>${f.code}</dt><dd>number <span lang="ja">番号</span></dd></div>
        <div><dt lang="ja">${esc(f.family.ja)}</dt><dd>family · ${esc(f.family.en)} <span lang="ja">${esc(f.family.reading)}</span></dd></div>
        <div><dt>${f.chapter.no}</dt><dd>wing · ${esc(f.chapter.en)} <span lang="ja">${f.chapter.ja}</span></dd></div>
      </dl>
      <p class="p-note"></p>
      <div class="p-tools">
        <button type="button" class="p-back"><b aria-hidden="true">←</b>${label}</button>
        <button type="button" class="p-wall">${bi("See it on the wall", "展示室で見る")}</button>
        <button type="button" class="p-photo">${bi("Take a photo", "写真を撮る")}</button>
        <button type="button" class="p-again" aria-label="Draw again もう一度描く" title="Draw again もう一度描く">↻</button>
      </div>
    </div>`;
    root.hidden = false;
    player = new Player(root.querySelector<HTMLDivElement>(".crest")!, id, { get: () => ({ ...settings.get(), loop: false, options: { widths: false } }) }, (caption) => {
      const note = root.querySelector(".p-note");
      if (note && caption) note.innerHTML = `<span>${esc(caption.en)}</span><span lang="ja">${esc(caption.ja)}</span>`;
    });
    player.play();
  }
  function close(goBack = true) {
    if (root.hidden) return false;
    player?.halt();
    root.hidden = true;
    root.innerHTML = "";
    if (goBack) back?.();
    return true;
  }
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !current) return;
    const id = current;
    if (event.target.closest(".p-back")) close();
    else if (event.target.closest(".p-photo")) photo(current, "poster");
    else if (event.target.closest(".p-wall")) {
      close(false);
      onWall(id);
    }
    else if (event.target.closest(".p-again")) player?.play();
  });

  return { open, close, photo, isOpen: () => !root.hidden };
}

