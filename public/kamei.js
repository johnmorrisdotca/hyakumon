import { surnames } from "./data/surnames.js";
export function kameiPath({ no, romaji }) {
    const slug = romaji.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return `/kamei/${no}/${slug}`;
}
export function kameiAt(path) {
    const match = /^\/kamei\/([^/]+)(?:\/([^/]+))?\/?$/.exec(path);
    if (!match?.[1])
        return undefined;
    const first = match[1];
    if (/^[0-9]+$/.test(first))
        return surnames[Number(first) - 1];
    if (match[2])
        return undefined;
    try {
        const alias = decodeURIComponent(first);
        return surnames.find((name) => name.ja === alias);
    }
    catch {
        return undefined;
    }
}
