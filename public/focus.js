// Focus mode: everything goes but one crest drawing itself, and then the next, like a slow slideshow.
// It is its own layer over the page, so leaving it puts back exactly what was there.
import { Player, SHARE_ICON, cover, esc, pad, recover, reduced, ruby, uncover } from "./core.js";
import { BRAND, BRAND_READING } from "./names.js";
import { translatePage } from "./i18n/index.js";
export function mountFocus(root, { cat, settings, onShare }) {
    root.innerHTML = `<div class="f-stage"><div class="f-circle"><div class="crest"></div></div></div>
    <p class="f-hint" data-t="focus.hint"></p>
    <footer><b lang="ja">${ruby(BRAND, BRAND_READING)}</b><span>hyakumon</span><i class="f-name"></i></footer>
    <button type="button" class="f-share" data-label="share.label">${SHARE_ICON}</button>
    <button type="button" class="f-exit" data-label="focus.leave" data-key="Esc">×</button>`;
    translatePage(root);
    const host = root.querySelector(".crest"), name = root.querySelector(".f-name");
    let ids = [], index = 0, player = null, timer = 0, idle = 0, open = false;
    let held = null;
    const show = (step = 0) => {
        clearTimeout(timer);
        player?.halt();
        index = (index + step + ids.length) % ids.length;
        const id = ids[index];
        if (!id)
            return;
        const n = cat.name(id);
        if (held)
            recover(held, id);
        else
            held = cover(id);
        name.innerHTML = `<span class="f-no"><small>№</small>${pad(cat.no(id))}</span><span class="f-ja" lang="ja">${ruby(n.ja, n.reading)}</span>${n.desc ? `<span class="f-en">${esc(n.desc)}</span>` : ""}`;
        player = new Player(host, id, { get: () => ({ ...settings.get(), loop: false, options: { widths: false } }) });
        // when one crest is finished it rests a moment, then the next begins (under reduced motion each simply rests longer)
        player.onEnd = () => (timer = setTimeout(() => open && show(1), reduced.matches ? 6500 : 2800));
        player.play();
    };
    const stir = () => {
        root.classList.remove("idle");
        clearTimeout(idle);
        idle = setTimeout(() => root.classList.add("idle"), 3000);
    };
    function close() {
        if (!open)
            return;
        open = false;
        held && uncover(held);
        held = null;
        clearTimeout(timer);
        clearTimeout(idle);
        player?.halt();
        root.classList.remove("open");
        setTimeout(() => {
            if (open)
                return;
            root.hidden = true;
            host.innerHTML = "";
        }, reduced.matches ? 0 : 500);
    }
    addEventListener("keydown", (event) => {
        if (!open)
            return;
        const steps = { ArrowRight: 1, ArrowDown: 1, " ": 1, ArrowLeft: -1, ArrowUp: -1 };
        const step = steps[event.key];
        if (event.key === "Escape" || event.key === "." || event.key.toLowerCase() === "z")
            close();
        else if (step)
            show(step);
        else
            return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);
    let down = null;
    root.addEventListener("pointerdown", (event) => (down = { x: event.clientX, y: event.clientY }));
    root.addEventListener("pointerup", (event) => {
        if (!down || (event.target instanceof Element && event.target.closest(".f-exit, .f-share")))
            return;
        const dx = event.clientX - down.x;
        down = null;
        if (Math.abs(dx) > 40)
            show(dx < 0 ? 1 : -1);
    });
    root.addEventListener("pointermove", stir);
    root.querySelector(".f-exit").addEventListener("click", close);
    root.querySelector(".f-share").addEventListener("click", () => {
        const id = ids[index];
        if (id)
            onShare(id);
    });
    return {
        isOpen: () => open,
        close,
        /** `list` is the crests to step through, `at` where to begin, `look` "sun" (the red disc) or "sheet" (the work's paper). */
        open(list, at, look) {
            if (open || !list.length)
                return;
            ids = list;
            index = Math.max(0, at);
            open = true;
            root.dataset.look = look;
            root.hidden = false;
            root.classList.remove("hinted");
            void root.offsetWidth;
            root.classList.add("open", "hinted");
            stir();
            show(0);
        },
    };
}
