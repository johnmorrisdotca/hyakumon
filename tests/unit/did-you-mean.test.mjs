// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
// The page's own modules ask about the screen as they load.
window.matchMedia = () => ({ matches: false, addEventListener() {} });
const { didYouMean } = await import("../../src/concepts/2/did-you-mean.ts");

const suggested = (typed) => /data-suggest="([^"]*)"/.exec(didYouMean(typed))?.[1] ?? null;

describe("did you mean, for a crest search that found nothing", () => {
  it("finds what a misspelling meant", () => {
    const meant = [["holyhock", "hollyhock"], ["ginko", "Ginkgo"], ["chrisanthemum", "Chrysanthemum"], ["paulonia", "Paulownia"], ["gardnia", "Gardenia"], ["walnt", "Walnut"], ["cherry blosom", "Cherry blossom"], ["bambbo", "Bamboo"], ["cedr", "Cedar"], ["tachibna", "Tachibana"], ["clematsi", "Clematis"], ["mistletow", "Mistletoe"], ["wisterai", "Wisteria"], ["gentain", "Gentian"], ["butterfy", "Butterfly"], ["dragonfy", "Dragonfly"], ["lightening", "Lightning"], ["mountian", "Mountain"], ["umbrela", "Umbrella"], ["folding fna", "Folding fan"]];
    expect(meant.map(([typed]) => suggested(typed))).toEqual(meant.map(([, name]) => name));
  });

  it("offers nothing for nonsense, numbers or short text", () => {
    for (const typed of ["qwertyuiop", "zzzzzz", "xkcdvq", "blorptang", "asdfghjk", "1985", "kkx", "家紋"]) expect(suggested(typed), typed).toBeNull();
  });
});
