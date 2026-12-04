// How the Hall of Samurai's houses are split between its rooms: a house's crests are never split, and a room holds at most eight.
export function samuraiBays(houses) {
  const bays = [[]];
  for (const house of houses) {
    if (bays.at(-1).length + house.crests.length > 8) bays.push([]);
    for (const id of house.crests) bays.at(-1).push({ id, house });
  }
  return bays;
}
