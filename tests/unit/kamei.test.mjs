import { MANIFEST } from "@johnmorrisdotca/kamon-crests/manifest";
import { readingsOf } from "@johnmorrisdotca/nanori";
import { expect, test } from "vitest";
import { surnames } from "../../src/concepts/2/data/surnames.ts";
import { kameiAt, kameiPath } from "../../src/concepts/2/kamei.ts";

test("the 216 distinct spellings follow the frequency of their most common reading", () => {
  const expected = `
    佐藤 鈴木 中村 田中 伊藤 高橋 山本 小林 井上 加藤 吉田 山田 渡辺 佐々木 松本 森 木村 林
    山口 清水 石川 池田 岡田 中野 前田 橋本 石井 長谷川 青木 小川 三浦 阿部 中川 中山 中島 藤田
    近藤 上田 斎藤 今井 村上 藤井 原 山下 後藤 岡本 太田 小野 松田 石田 遠藤 山崎 原田 西村
    金子 竹内 福田 坂本 丸山 田村 和田 上野 内田 柴田 安藤 酒井 横山 藤原 森田 松井 斉藤 久保
    野村 高木 大野 大塚 宮崎 伊東 藤本 小島 武田 村田 水野 新井 宮本 木下 三宅 五十嵐 安田 佐野
    杉山 工藤 中西 谷口 服部 青山 平野 辻 永井 星野 松尾 秋山 大西 野口 大島 桜井 今村 島田
    小山 高田 西川 吉川 北村 久保田 黒田 齋藤 古川 岩崎 大橋 松岡 本田 石原 大谷 千葉 南 市川
    堀 内藤 土屋 増田 小松 樋口 上原 大久保 河野 西田 飯田 荒木 矢野 吉村 杉本 菊池 岩田 山内
    関 高野 小池 尾崎 天野 川崎 川村 篠原 田口 望月 吉岡 三木 浅野 川口 牧野 松村 川上 福島
    松浦 松下 永田 小泉 平田 古賀 八木 白石 中田 平井 北川 野田 奥田 菊地 中原 森本 大森 片岡
    岡村 西山 広瀬 松原 渡邉 岡 川島 大石 片山 河合 熊谷 渡邊 栗原 白井 中井 松永 山中 早川
    三好 岡崎 菅原 三上 宮田 小田 馬場 本間 福井 水谷 田辺 谷 中尾 武藤 森下 小西 吉野 高山
  `.trim().split(/\s+/);
  expect(expected).toHaveLength(216);
  expect(surnames.map((name) => name.ja)).toEqual(expected);
  let previous = Infinity;
  for (const name of surnames) {
    const [first] = readingsOf(name.ja, { kind: "family" });
    expect(first.hiragana, name.ja).toBe(name.reading);
    expect(first.romaji, name.ja).toBe(name.romaji);
    expect(first.count, name.ja).toBeLessThanOrEqual(previous);
    previous = first.count;
  }
});

test("each plaque has the recorded crests for its exact spelling", () => {
  for (const name of surnames) {
    const ids = MANIFEST.filter((crest) => crest.families.some((family) => family.ja === name.ja))
      .map((crest) => crest.id);
    expect(name.crests, name.ja).toEqual(ids);
  }
  expect(kameiAt("/kamei/青山").crests).toEqual([]);
});

test("numbers distinguish names with the same reading and survive a changed slug", () => {
  expect(kameiPath(surnames[0])).toBe("/kamei/1/sato");
  expect(kameiPath(surnames[215])).toBe("/kamei/216/takayama");
  expect(kameiPath(kameiAt("/kamei/%E9%9D%92%E5%B1%B1"))).toBe("/kamei/96/aoyama");
  expect(kameiAt("/kamei/39/saito").ja).toBe("斎藤");
  expect(kameiAt("/kamei/71/saito").ja).toBe("斉藤");
  expect(kameiAt("/kamei/1/old")).toBe(surnames[0]);
  expect(kameiAt("/kamei/1/%FF")).toBe(surnames[0]);
  for (const path of ["/kamei", "/kamei/0", "/kamei/217", "/kamei/saito", "/kamei/%FF", "/kamei/1/sato/extra"]) {
    expect(kameiAt(path)).toBeUndefined();
  }
});
