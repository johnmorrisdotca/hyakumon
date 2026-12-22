// The museum plan's search: a room number, a gallery's family name, or a crest, matched as the Directory matches.
import { crestHits, loadCatalogue } from "./core.js";
import { matcher, prepareSearch } from "./search.js";
export { prepareSearch };
const cat = loadCatalogue();
/** The rooms a query means, best first: a gallery number ("6", "006·2"), then galleries by family name, then the rooms where a matching crest hangs. */
export function planHits(rooms, query, limit = 8) {
    const galleries = rooms.filter((room) => room.kind === "gallery");
    const hits = new Map();
    const [, number, part] = /^0*(\d+)(?:[·.\-\u2013](\d+))?$/.exec(query) ?? [];
    if (number)
        for (const room of galleries)
            if (room.number === Number(number) && (!part || room.part + 1 === Number(part)))
                hits.set(room.key, { room: room.key });
    if (!hits.size) {
        const found = matcher(query);
        for (const { key, family } of galleries)
            if (found([family.id, family.ja, family.reading], [family.ja, family.reading]))
                hits.set(key, { room: key });
        for (const { key, family } of galleries)
            if (found([family.en, cat.familyDesc(family)], []))
                hits.set(key, { room: key });
        const ids = crestHits(cat, query);
        for (const id of ids) {
            if (hits.size >= limit)
                break;
            const room = galleries.find((each) => each.crests.includes(id)) ?? rooms.find((each) => each.crests.includes(id));
            if (room && !hits.has(room.key))
                hits.set(room.key, { room: room.key, crest: id });
        }
    }
    return [...hits.values()].slice(0, limit);
}
