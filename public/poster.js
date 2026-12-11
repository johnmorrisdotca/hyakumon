// A crest's own exhibition poster, in the manner of the entrance, and "take a photo": three files a visitor can save.
// Images are drawn on a canvas in the browser from the package's own SVG. Nothing is sent anywhere.
import { CDN, Player, SHARE_ICON, captionText, complexity, cover, esc, pad, recover, ruby, uncover } from "./core.js";
import { lang, onLang, t, translatePage } from "./i18n/index.js";
import { BRAND } from "./names.js";
import { languageButton } from "./picker.js";
import sky from "./data/sky.js";
import { isRecord, prefs } from "./store.js";
const GOTHIC = `"Helvetica Neue", Helvetica, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", Arial, sans-serif`;
const RED = "#d3281d", BLACK = "#141414";
const framed = (() => {
    try {
        return window.self !== window.top;
    }
    catch {
        return true;
    }
})();
/** How a name is set on the poster: one line up to three characters, then two lines, never more; the size follows. */
export function titleLines(name) {
    const chars = [...name];
    if (chars.length <= 3)
        return [name];
    // a long name breaks near its middle, and if it can, after a kana and in front of a kanji, so a word is not cut in two
    const half = Math.ceil(chars.length / 2);
    const kana = (c) => c !== undefined && /[\u3041-\u309f]/.test(c);
    const around = [half, half + 1, half - 1];
    const cut = chars.length > 8 ? around.find((i) => kana(chars[i - 1]) && !kana(chars[i])) ?? around.find((i) => !kana(chars[i])) ?? half : half;
    return [chars.slice(0, cut).join(""), chars.slice(cut).join("")];
}
export function mountPoster(root, dialog, { cat, settings, onWall, onFocus, onShare }) {
    const facts = (id) => {
        const family = cat.family[cat.familyOf[id]];
        const chapter = cat.chapter[family.chapter];
        return { id, ...cat.name(id), family, chapter, familyDesc: cat.familyDesc(family), chapterName: cat.chapterName(chapter), code: `${pad(family.no)}–${pad(family.crests.indexOf(id) + 1, 2)}` };
    };
    const svgOf = (id) => import(/* @vite-ignore */ `${CDN}crests/${id}.js`).then(({ default: svg }) => {
        if (typeof svg !== "string")
            throw new Error("The crest has no drawing");
        return svg;
    });
    const picture = (svg, color, size) => new Promise((done, fail) => {
        const image = new Image();
        image.onload = () => done(image);
        image.onerror = () => fail(new Error("the crest could not be drawn"));
        image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(/currentColor/g, color).replace("<svg ", `<svg width="${size}" height="${size}" `));
    });
    const canvasOf = (w, h) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        return [canvas, canvas.getContext("2d")];
    };
    const text = (ctx, string, x, y, font, color = BLACK, spacing = 0, align = "left") => {
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        if ("letterSpacing" in ctx)
            ctx.letterSpacing = spacing + "px";
        ctx.fillText(string, x, y);
    };
    // ----- the three files -----
    async function crestPng(f) {
        const [canvas, ctx] = canvasOf(2048, 2048);
        ctx.drawImage(await picture(await svgOf(f.id), BLACK, 2048), 0, 0, 2048, 2048);
        return canvas;
    }
    async function framedPng(f) {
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
        if (f.desc)
            text(ctx, f.desc, 290, 2104, `400 38px ${GOTHIC}`);
        text(ctx, "hyakumon.com", 1750, 2104, `700 28px ${GOTHIC}`, RED, 5, "right");
        return canvas;
    }
    async function posterPng(f) {
        const [canvas, ctx] = canvasOf(2400, 1500);
        await sheet(f.id, ctx, 2400, 1500, [2400, 1500]);
        return canvas;
    }
    // ----- the page's own poster, painted -----
    // The poster is laid out by the page itself, in a hidden copy of the page at the size of the picture, and each of its
    // lines, rules and circles is painted where that copy puts it, so the picture and the page cannot drift apart.
    let copy = null;
    async function copyOf(id, width, height) {
        if (!copy || copy.dataset.crest !== id || copy.dataset.lang !== lang()) {
            copy?.remove();
            copy = Object.assign(document.createElement("iframe"), { title: "" });
            copy.dataset.crest = id;
            copy.dataset.lang = lang();
            copy.tabIndex = -1;
            copy.setAttribute("aria-hidden", "true");
            copy.style.cssText = "position:fixed;left:-99999px;top:0;border:0;pointer-events:none";
            copy.style.width = width + "px";
            copy.style.height = height + "px";
            copy.src = `${new URL("/", location.href).href}?${new URLSearchParams({ sheet: id, lang: lang() })}`;
            document.body.append(copy);
        }
        copy.style.width = width + "px";
        copy.style.height = height + "px";
        for (let i = 0; i < 400 && copy.contentDocument?.body?.dataset.sheet !== "ready"; i++)
            await new Promise((done) => setTimeout(done, 50));
        if (copy?.contentDocument?.body?.dataset.sheet !== "ready")
            throw new Error("the poster could not be laid out");
        await new Promise((done) => setTimeout(done, 150));
        if (!copy?.contentDocument)
            throw new Error("The poster page has closed");
        return copy.contentDocument;
    }
    dialog.addEventListener("close", () => {
        copy?.remove();
        copy = null;
    });
    /** Paints the page's poster for crest `id` onto `ctx`, `w` by `h`. `layout` is the size of the picture it will be saved at, which decides the page's layout. */
    async function sheet(id, ctx, w, h, layout) {
        const scale = layout[1] > layout[0] ? Math.max(1, Math.round(layout[0] / 400)) : Math.max(1, Math.round(layout[0] / 1440));
        const cw = Math.round(layout[0] / scale), ch = Math.round(layout[1] / scale);
        const doc = await copyOf(id, cw, ch);
        const win = doc.defaultView;
        const range = doc.createRange();
        ctx.save();
        ctx.scale(w / cw, h / ch);
        ctx.fillStyle = win.getComputedStyle(doc.querySelector(".xposter")).backgroundColor;
        ctx.fillRect(0, 0, cw, ch);
        if (win.getComputedStyle(doc.querySelector(".crest-poster")).backgroundImage !== "none") {
            ctx.fillStyle = "rgba(20,20,20,.07)";
            for (let i = 0; i < 12; i++)
                ctx.fillRect(40 + (i * (cw - 80)) / 12, 0, 1, ch);
        }
        async function paint(node) {
            const style = win.getComputedStyle(node);
            if (style.display === "none" || style.visibility === "hidden")
                return;
            const box = node.getBoundingClientRect();
            ctx.save();
            if (style.mixBlendMode !== "normal")
                ctx.globalCompositeOperation = style.mixBlendMode;
            if (style.overflowX !== "visible") {
                ctx.beginPath();
                ctx.rect(box.left, box.top, box.width, box.height);
                ctx.clip();
            }
            if (node.matches(".sun")) {
                ctx.fillStyle = style.backgroundColor;
                ctx.beginPath();
                ctx.arc(box.left + box.width / 2, box.top + box.height / 2, box.width / 2, 0, Math.PI * 2);
                ctx.fill();
                const crest = node.querySelector(".crest").getBoundingClientRect();
                const svg = new XMLSerializer().serializeToString(node.querySelector(".crest svg"));
                ctx.drawImage(await picture(svg, style.color, Math.round((crest.width * w) / cw)), crest.left, crest.top, crest.width, crest.height);
            }
            else if (node.matches(".cx em")) {
                const meter = parseFloat(node.style.getPropertyValue("--meter")) / 100;
                ctx.fillStyle = "#141414";
                ctx.fillRect(box.left, box.top, box.width * meter, box.height);
                ctx.fillStyle = "rgba(20,20,20,.14)";
                ctx.fillRect(box.left + box.width * meter, box.top, box.width * (1 - meter), box.height);
            }
            else {
                for (const side of ["Top", "Bottom"]) {
                    const width = parseFloat(style[`border${side}Width`]);
                    if (width > 0 && style[`border${side}Style`] !== "none") {
                        ctx.fillStyle = style[`border${side}Color`];
                        ctx.fillRect(box.left, side === "Top" ? box.top : box.bottom - width, box.width, width);
                    }
                }
                for (const child of node.childNodes) {
                    if (child.nodeType === Node.ELEMENT_NODE)
                        await paint(child);
                    else if (child.nodeType === Node.TEXT_NODE && child.data.trim()) {
                        const content = child.data;
                        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
                        ctx.fillStyle = style.color;
                        ctx.textBaseline = "alphabetic";
                        const ascent = ctx.measureText("M").fontBoundingBoxAscent ?? parseFloat(style.fontSize) * 0.9;
                        for (let at = 0; at < content.length;) {
                            const length = (content.codePointAt(at) ?? 0) > 0xffff ? 2 : 1;
                            const letter = content.slice(at, at + length);
                            range.setStart(child, at);
                            range.setEnd(child, at + length);
                            const where = range.getClientRects()[0];
                            if (where && letter.trim())
                                ctx.fillText(style.textTransform === "uppercase" ? letter.toUpperCase() : letter, where.left, where.top + ascent);
                            at += length;
                        }
                    }
                }
            }
            ctx.restore();
        }
        try {
            await paint(doc.querySelector(".crest-poster"));
        }
        finally {
            ctx.restore();
        }
    }
    // ----- saving -----
    const say = (html) => (dialog.querySelector(".photo-said").innerHTML = html);
    function save(blob, name) {
        const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 20000);
        say(t("photo.saved", { name }) + (framed ? `<br />${t("photo.blocked")}` : ""));
    }
    async function take(kind) {
        const f = facts(dialog.dataset.crest);
        say(t("photo.making"));
        try {
            if (kind === "svg")
                return save(new Blob([await svgOf(f.id)], { type: "image/svg+xml" }), `${f.id}.svg`);
            const canvas = await (kind === "crest" ? crestPng(f) : dialog.dataset.mode === "poster" ? posterPng(f) : framedPng(f));
            const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
            if (!blob)
                throw new Error("no image");
            save(blob, kind === "crest" ? `${f.id}.png` : `${f.id}-${dialog.dataset.mode === "poster" ? "poster" : "framed"}.png`);
        }
        catch {
            say(t("photo.failed"));
        }
    }
    // ----- wallpapers: drawn on this device, at the size asked for, one at a time -----
    const SIZES = [
        ["screen", () => t("photo.size.screen"), () => [Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)]],
        ["iphone", () => "iPhone 1290 × 2796", () => [1290, 2796]],
        ["iphone-small", () => "iPhone 1179 × 2556", () => [1179, 2556]],
        ["android", () => "Android 1440 × 3120", () => [1440, 3120]],
        ["android-small", () => "Android 1080 × 2400", () => [1080, 2400]],
        ["desktop", () => `${t("photo.size.desktop")} 2560 × 1440`, () => [2560, 1440]],
        ["4k", () => "4K 3840 × 2160", () => [3840, 2160]],
        ["5k", () => "5K 5120 × 2880", () => [5120, 2880]],
    ];
    const STYLES = ["poster", "paper", "dark"];
    /** One wallpaper, at any size. On a phone the crest sits below the clock and above the home bar; on a desktop, clear of the menu bar and the Dock. */
    async function wallpaper(ctx, w, h, style, f, layout = [w, h]) {
        const css = getComputedStyle(document.documentElement);
        const ink = css.getPropertyValue("--ink").trim() || BLACK, paper = css.getPropertyValue("--paper").trim() || "#fbfaf7";
        const tall = h > w, u = Math.min(w, h);
        const svg = await svgOf(f.id);
        if (style === "poster")
            return sheet(f.id, ctx, w, h, layout);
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
        const [key, , size] = SIZES.find((s) => s[0] === dialog.querySelector(".wp-size").value);
        return { key, size: size(), style: dialog.querySelector(".wp-styles [aria-pressed=true]").dataset.style };
    };
    async function preview() {
        const { size: [w, h], style } = chosen();
        const k = Math.min(300 / w, 230 / h) * 2;
        const canvas = dialog.querySelector(".wp-preview");
        canvas.width = Math.round(w * k);
        canvas.height = Math.round(h * k);
        canvas.style.width = canvas.width / 2 + "px";
        canvas.style.height = canvas.height / 2 + "px";
        dialog.querySelector(".wp-dims").textContent = `${w} × ${h}`;
        try {
            await wallpaper(canvas.getContext("2d"), canvas.width, canvas.height, style, facts(dialog.dataset.crest), [w, h]);
        }
        catch {
            /* the preview is only a preview */
        }
    }
    async function saveWallpaper() {
        const f = facts(dialog.dataset.crest);
        const { key, size: [w, h], style } = chosen();
        say(t("photo.preparing"));
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)));
        const [canvas, ctx] = canvasOf(w, h);
        try {
            await wallpaper(ctx, w, h, style, f);
            const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
            if (!blob)
                throw new Error("no image");
            save(blob, `${f.id}-${key}.png`);
        }
        catch {
            say(t("photo.failed"));
        }
        // give the memory back at once: a 5K canvas is large
        canvas.width = canvas.height = 0;
    }
    const photoPrefs = () => {
        const saved = prefs.get("photo");
        return isRecord(saved) ? saved : {};
    };
    dialog.addEventListener("click", (event) => {
        if (!(event.target instanceof Element))
            return;
        if (event.target === dialog || event.target.closest(".photo-close"))
            return dialog.close();
        const choice = event.target.closest("[data-kind]");
        if (choice?.dataset.kind)
            return take(choice.dataset.kind);
        const style = event.target.closest("[data-style]");
        if (style) {
            for (const b of dialog.querySelectorAll("[data-style]"))
                b.setAttribute("aria-pressed", String(b === style));
            prefs.set("photo", { ...photoPrefs(), style: style.dataset.style });
            return preview();
        }
        if (event.target.closest(".wp-save"))
            saveWallpaper();
    });
    dialog.addEventListener("change", (event) => {
        if (!(event.target instanceof HTMLSelectElement) || !event.target.matches(".wp-size"))
            return;
        prefs.set("photo", { ...photoPrefs(), size: event.target.value });
        preview();
    });
    /** `mode` is "work" (the crest as it hangs, framed) or "poster". */
    function photo(id, mode) {
        const f = facts(id);
        dialog.dataset.crest = id;
        dialog.dataset.mode = mode;
        const last = photoPrefs();
        const style = typeof last.style === "string" && STYLES.includes(last.style) ? last.style : "poster";
        const size = SIZES.some((z) => z[0] === last.size) ? last.size : "screen";
        dialog.innerHTML = `<div class="photo">
      <header><h2>${t("strip.photo")}</h2><p class="photo-of"><span lang="ja">${ruby(f.ja, f.reading)}</span> ${esc(f.desc)}</p><button type="button" class="photo-close" aria-label="${t("chrome.close")}" title="${t("chrome.close")}">×</button></header>
      <div class="photo-files">
        <h3>${t("photo.pictures")}</h3>
        <button type="button" data-kind="framed"><b>${mode === "poster" ? t("photo.poster") : t("photo.framed")}</b><small>PNG · ${f.id}-${mode === "poster" ? "poster" : "framed"}.png</small></button>
        <button type="button" data-kind="crest"><b>${t("photo.alone")}</b><small>PNG · 2048 px · ${t("photo.clear")} · ${f.id}.png</small></button>
        <button type="button" data-kind="svg"><b>${t("photo.svg")}</b><small>SVG · ${f.id}.svg</small></button>
      </div>
      <div class="photo-wall">
        <h3>${t("photo.wallpaper")}</h3>
        <div class="wp-stage"><canvas class="wp-preview"></canvas><small class="wp-dims"></small></div>
        <div class="wp-styles" role="group" aria-label="${t("photo.style")}">${STYLES.map((key) => `<button type="button" data-style="${key}" aria-pressed="${key === style}">${t(`photo.style.${key}`)}</button>`).join("")}</div>
        <select class="wp-size" aria-label="${t("photo.size")}">${SIZES.map(([key, label]) => `<option value="${key}"${key === size ? " selected" : ""}>${label()}</option>`).join("")}</select>
        <button type="button" class="wp-save">${t("photo.save")}</button>
      </div>
      <p class="photo-said" role="status">${framed ? t("photo.mayBlock") : ""}</p>
    </div>`;
        dialog.showModal();
        preview();
    }
    // ----- the poster view -----
    let player = null, back, current = null;
    let held = null, shown = null;
    /** `card` is the clean sheet the preview pictures are taken of: no buttons, no address change, and the crest already finished. It resolves when the crest is on the paper.
        `label` is the key of the words on the way back. */
    function open(id, { label, onBack, card = false, sheet = false }) {
        // `sheet` is the page's own poster without its buttons, the picture a download is painted from
        const plain = card || sheet;
        const f = facts(id);
        shown = { label, onBack, card: plain };
        current = id;
        back = onBack;
        player?.halt();
        if (!plain) {
            if (held)
                recover(held, id);
            else
                held = cover(id);
        }
        const annotated = !plain && f.reading?.trim() && /\p{Script=Han}/u.test(f.ja);
        const lines = annotated ? [f.ja] : titleLines(f.ja);
        const longest = Math.max(...lines.map((l) => [...l].length));
        const heading = annotated ? ruby(f.ja, f.reading) : lines.map(esc).join("<br />");
        const familyName = ruby(f.family.ja, plain ? null : f.family.reading);
        const small = (text) => (text ? `<span>${esc(text)}</span>` : "");
        root.innerHTML = `<div class="poster crest-poster" style="--chars:${longest};--lines:${lines.length}">
      <p class="p-top"><span lang="ja">${familyName}</span>${small(f.familyDesc)}<span class="p-no">№ ${f.code}</span>${plain ? "" : languageButton("quiet")}</p>
      <div class="sun"><div class="crest"></div></div>
      <h1 class="p-title"><span lang="ja">${heading}</span><small>${esc(f.desc)}</small></h1>
      ${annotated ? "" : `<p class="p-tag"><span lang="ja">${esc(f.reading)}</span>${small(f.desc)}</p>`}
      <dl class="p-figures">
        <div><dt>${f.code}</dt><dd>${t("poster.number")}</dd></div>
        <div><dt lang="ja">${familyName}</dt><dd>${t("poster.family")}${f.familyDesc ? ` · ${esc(f.familyDesc)}` : ""}${plain ? ` <span lang="ja">${esc(f.family.reading)}</span>` : ""}</dd></div>
        <div><dt>${f.chapter.no}</dt><dd>${t("poster.wing")} · ${esc(f.chapterName)}</dd></div>
      </dl>
      <p class="p-number"><small>№</small><b>${pad(cat.no(id))}</b><span>${id}</span>${complexity(cat, id)}</p>
      ${plain ? `<p class="p-brand"><b lang="ja">${BRAND}</b><span>hyakumon.com</span></p>` : `<p class="p-note"></p>
      <div class="p-tools">
        <button type="button" class="p-back"><b aria-hidden="true">←</b><span>${t(label)}</span></button>
        <button type="button" class="p-wall">${t("splash.wall")}</button>
        <button type="button" class="p-photo">${t("strip.photo")}</button>
        ${/\p{Script=Han}/u.test(f.ja) ? `<button type="button" class="p-kanji">${t("kanji.title")}</button>` : ""}
        ${id in sky.crests ? `<button type="button" class="p-sky">${t("sky.title")}</button>` : ""}
        <button type="button" class="p-share" data-title="strip.share">${SHARE_ICON}<span>${t("share.label")}</span></button>
        <button type="button" class="p-focus" data-label="corner.focus" data-key=".">◎</button>
        <button type="button" class="p-again" data-label="strip.again">↻</button>
      </div>`}
    </div>`;
        translatePage(root);
        root.hidden = false;
        player = new Player(root.querySelector(".crest"), id, { get: () => ({ ...settings.get(), loop: false, options: { widths: false } }) }, (caption) => {
            const note = root.querySelector(".p-note");
            if (note && caption)
                note.innerHTML = `<span>${esc(captionText(caption))}</span>`;
        });
        return plain ? player.still() : player.play();
    }
    function close(goBack = true) {
        if (root.hidden)
            return false;
        held && uncover(held);
        held = null;
        player?.halt();
        root.hidden = true;
        root.innerHTML = "";
        if (goBack)
            back?.();
        return true;
    }
    root.addEventListener("click", (event) => {
        if (!(event.target instanceof Element) || !current)
            return;
        const id = current;
        if (event.target.closest(".p-back"))
            close();
        else if (event.target.closest(".p-photo"))
            photo(current, "poster");
        else if (event.target.closest(".p-kanji"))
            import("./kanji-panel.js").then((module) => module.openKanjiPanel(cat.name(id)));
        else if (event.target.closest(".p-sky"))
            import("./sky-panel.js").then((module) => module.openSkyPanel(id, cat.name(id)));
        else if (event.target.closest(".p-wall")) {
            close(false);
            onWall(id);
        }
        else if (event.target.closest(".p-again"))
            player?.play();
        else if (event.target.closest(".p-focus"))
            onFocus(current);
        else if (event.target.closest(".p-share"))
            onShare(current);
    });
    onLang(() => !root.hidden && current && shown && !shown.card && open(current, shown));
    return { open, close, photo, isOpen: () => !root.hidden, current: () => current };
}
