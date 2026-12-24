/** Kept whole when a name goes on two lines, beside the name of the crest's own family. */
const WHOLE = ["八重", "五三", "五七", "大久保", "宇和島"];
/** How a name is set on the poster: one line up to three characters, then two lines, never more; the size follows. */
export function titleLines(name, family) {
    const chars = [...name];
    if (chars.length <= 3)
        return [name];
    const kana = (c) => c !== undefined && /[\u3041-\u309f]/.test(c);
    const whole = [family, ...WHOLE].filter((word) => word.length > 1);
    // the lower the price, the better the place: two even lines, broken where a word ends
    const price = (at) => {
        const before = chars[at - 1], after = chars[at], left = chars.slice(0, at).join("");
        const inWord = whole.some((word) => name.includes(word) && left.length > name.indexOf(word) && left.length < name.indexOf(word) + word.length);
        const join = inWord ? 9
            : left.endsWith("石持ち") || (before === "に" && !kana(chars[at - 2])) ? 0
                : kana(after) ? 9
                    : before === "の" ? (at === chars.length - 1 ? 1.4 : 0.6)
                        : before === "つ" ? 2
                            : kana(before) ? (kana(chars[at + 1]) && !/[のつに]/.test(chars[at + 1]) && !name.startsWith("向こう", left.length) ? 1.8 : 0.5)
                                : family.length > 1 && name.startsWith(family, left.length) ? 0.5 : 1.6;
        return Math.max(at, chars.length - at) + join;
    };
    let cut = 1;
    for (let at = 2; at < chars.length; at++)
        if (price(at) < price(cut))
            cut = at;
    return [chars.slice(0, cut).join(""), chars.slice(cut).join("")];
}
