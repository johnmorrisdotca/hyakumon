// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import catalogue from "../../src/concepts/2/catalogue.ts";

vi.stubGlobal("matchMedia", () => ({ matches: true }));
const { titleLines } = await import("../../src/concepts/2/poster.ts");

const familyOf = Object.fromEntries(catalogue.families.flatMap((family) => family.crests.map((id) => [id, family.ja])));
const names = Object.entries(catalogue.crests).map(([id, crest]) => ({ name: crest[1], family: familyOf[id] }));

describe("the two lines of a name on its poster", () => {
  it.each([
    ["葵", "葵", "葵"],
    ["向かい波", "波", "向かい/波"],
    ["丸に立ち葵", "葵", "丸に/立ち葵"],
    ["中輪に三つ星に一の字", "星", "中輪に/三つ星に一の字"],
    ["追い掛け波", "波", "追い掛け/波"],
    ["三つ組合せ銀杏", "銀杏", "三つ組合せ/銀杏"],
    ["剣唐花崩し", "唐花", "剣/唐花崩し"],
    ["五つ茶の実", "茶の実", "五つ/茶の実"],
    ["石持ち違い鷹の羽", "鷹の羽", "石持ち/違い鷹の羽"],
    ["丸にいの字", "文字", "丸に/いの字"],
  ])("sets %s of the %s family as %s", (name, family, lines) => {
    expect(titleLines(name, family).join("/")).toBe(lines);
  });

  it("keeps every name whole, on two lines at most, and never cuts a word off its kana", () => {
    for (const { name, family } of names) {
      const lines = titleLines(name, family);
      expect(lines.join("")).toBe(name);
      expect(lines.length).toBe([...name].length > 3 ? 2 : 1);
      if (/[^\u3041-\u309f]/.test(name) && lines.length === 2 && !lines[0].endsWith("に")) expect(lines[1], name).not.toMatch(/^[\u3041-\u309f]/);
    }
  });
});
