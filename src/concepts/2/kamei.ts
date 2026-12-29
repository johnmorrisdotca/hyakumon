import { surnames } from "./data/surnames.js";

export type Surname = (typeof surnames)[number];

export function kameiPath({ no, romaji }: Surname) {
  const slug = romaji.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return `/kamei/${no}/${slug}`;
}

export function kameiAt(path: string) {
  const match = /^\/kamei\/([^/]+)(?:\/([^/]+))?\/?$/.exec(path);
  if (!match?.[1]) return undefined;
  const first = match[1];
  if (/^[0-9]+$/.test(first)) return surnames[Number(first) - 1];
  if (match[2]) return undefined;
  try {
    const alias = decodeURIComponent(first);
    return surnames.find((name) => name.ja === alias);
  } catch {
    return undefined;
  }
}
