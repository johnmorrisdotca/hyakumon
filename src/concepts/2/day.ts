// Which day a page shows and which crest belongs to it. A dated address must show the same crest for good.
const DAY = 86400000;
export const FIRST_DAY = "2026-12-03";
export const DAYS_AHEAD = 7;
// Each round says from which day the crests up to which number take their turn. When a release adds crests, add a round that starts more than
// DAYS_AHEAD days from then; never change a round that has begun.
const ROUNDS = [{ from: FIRST_DAY, upTo: 1249 }];

export const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** The day an address names, or null when it is not a date, is before the site's first day, or is more than DAYS_AHEAD days away. */
export function parseDay(text: string, today: Date) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) ?? [];
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return year && dayKey(date) === text && text >= FIRST_DAY && text <= dayKey(addDays(today, DAYS_AHEAD)) ? date : null;
}

/** The day's crest number round: the highest crest number taking its turn on that day. */
export const roundFor = (date: Date) => ROUNDS.findLast((round) => round.from <= dayKey(date))?.upTo ?? ROUNDS[0]!.upTo;

/** The index of the day's crest among `count`: a step co-prime with the count, so every crest comes round once before any repeats. */
export const pickFor = (date: Date, count: number) => {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  return (((days * 7919 + 13) % count) + count) % count;
};
