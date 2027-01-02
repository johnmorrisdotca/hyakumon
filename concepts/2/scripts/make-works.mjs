// Writes the Other works catalogue from a repository list and the npm registry search response.
//   node concepts/2/scripts/make-works.mjs <repos.json> <registry-search.json>
//   gh repo list johnmorrisdotca --limit 200 --json name,description,homepageUrl,url,visibility,isArchived,isFork > repos.json
//   curl -s 'https://registry.npmjs.org/-/v1/search?text=@johnmorrisdotca&size=250' > registry-search.json
import { readFileSync, writeFileSync } from "node:fs";
import { FAMILY } from "@johnmorrisdotca/kazoku-ui/family-template";

const [reposFile, registryFile] = process.argv.slice(2);
const scope = "@johnmorrisdotca/";
const onNpm = new Map(JSON.parse(readFileSync(registryFile, "utf8")).objects
  .map(({ package: entry }) => entry)
  .filter((entry) => entry.name.startsWith(scope))
  .map((entry) => [entry.name.slice(scope.length), entry.links]));
if (!onNpm.size) throw new Error("no " + scope + " packages in " + registryFile);
// Public repositories left out on purpose.
const SKIP = [
  ".github", // organisation settings, not a work
  "johnmorrisdotca", // profile page
  "hotaru-releases", // release downloads only
  "hyakumon", // this site
  "johnmorrisdotca.github.io", // front page of the package sites
];
const repos = JSON.parse(readFileSync(reposFile, "utf8")).filter((r) => r.visibility === "PUBLIC" && !r.isArchived && !r.isFork && !SKIP.includes(r.name));

// Theme, then the Japanese word, English gloss and kana for each repository with a Japanese name.
// Readings use the matching written form and sense in JMdict. Narabe's reading comes from its own README.
const GROUPS = [
  ["games", { itsutsu: ["五つ", "five", "いつつ"], toranpu: ["トランプ", "playing cards"], hitotsu: ["一つ", "one", "ひとつ"], narabe: ["並べ", "line them up", "ならべ"], sugoroku: ["双六", "backgammon", "すごろく"], domino: ["ドミノ", "dominoes"], jarajara: ["ジャラジャラ", "the clatter of tiles"], gunjin: ["軍人", "soldier", "ぐんじん"], tenka: ["天下", "the whole realm", "てんか"], kumimoji: ["組み文字", "letters put together", "くみもじ"], kotoba: ["言葉", "words", "ことば"] }],
  ["puzzles", { tsunagi: ["繋ぎ", "joining", "つなぎ"], suido: ["水道", "water pipes", "すいどう"], kazu: ["数", "numbers", "かず"], meikyuu: ["迷宮", "maze", "めいきゅう"], jirai: ["地雷", "land mine", "じらい"], tobiishi: ["飛び石", "stepping stones", "とびいし"], karakuri: ["からくり", "contraptions"], houseki: ["宝石", "gems", "ほうせき"], kyuubu: ["キューブ", "cube"] }],
  ["dice", { korokoro: ["コロコロ", "rolling"], tane: ["種", "seed", "たね"] }],
  ["japanese", { jisho: ["辞書", "dictionary", "じしょ"], bushu: ["部首", "kanji radicals", "ぶしゅ"], hikidashi: ["引き出し", "a drawer", "ひきだし"], nanori: null, kirimoji: ["切り文字", "cut-out letters", "きりもじ"], dokokana: ["どこかな", "where could it be?"], darekana: ["誰かな", "I wonder who it is", "だれかな"] }],
  ["crests", { "kamon-crests": ["家紋", "family crests", "かもん"] }],
  ["world", { chizu: ["地図", "map", "ちず"], hata: ["旗", "flag", "はた"], kuni: ["国", "country", "くに"], "address-plus": null, "tatemono-towers": ["建物", "a building", "たてもの"], "fune-ships": ["船", "a ship", "ふね"], "ikimono-animals": ["生き物", "living things", "いきもの"], "hito-people": ["人", "a person", "ひと"], "tsumiki-bricks": ["積み木", "building blocks", "つみき"] }],
  ["money", { kamokamo: null, kinshu: null }],
  ["space", { "chikyu-earth": ["地球", "the Earth", "ちきゅう"], "wakusei-planets": ["惑星", "planets", "わくせい"], "hoshi-stars": ["星", "stars", "ほし"], "uchusen-rockets": ["宇宙船", "spaceship", "うちゅうせん"] }],
  ["sports", { "taisen-brackets": ["対戦", "a match", "たいせん"], "kyogijo-stadiums": ["競技場", "stadium", "きょうぎじょう"], "dougu-sports": ["道具", "gear", "どうぐ"], "senshu-jerseys": ["選手", "athlete", "せんしゅ"], "meigen-sports": ["名言", "famous words", "めいげん"] }],
  ["pictures", { "koyomi-calendars": ["暦", "calendar", "こよみ"], "hako-devices": ["箱", "box", "はこ"], "fuda-cards": ["札", "cards", "ふだ"], "kazoku-ui": ["家族", "family", "かぞく"] }],
  ["tools", { "sumilabu-client": null, sumilabu: null, "rest-in-pieces": null, ludishtein: null, korasiku: null }],
  ["fonts", { "michroma-jp": null, asanova: null, dotastra: null, "kamon-font": null, "moji-editor": null }],
];
const EXHIBITS = {
  nanori: { word: { ja: "名乗り", reading: "なのり" }, localized: true },
  "rest-in-pieces": { word: { ja: "レスト・イン・ピーシーズ" }, localized: true },
  "michroma-jp": { word: null, localized: true },
  asanova: { word: null, localized: true },
  dotastra: { word: null, localized: true },
  "kamon-font": { word: { ja: "家紋フォント", reading: "かもんフォント" }, localized: true },
  "moji-editor": { word: { ja: "文字", reading: "もじ" }, localized: true },
};
// Works whose repository is not in the public list: private, or under another account.
const UNLISTED = {
  kamokamo: { url: "", description: "Play-money prediction markets and stocks. Private beta." }, // private: no GitHub link
  sumilabu: { url: "", description: "Firmware for small displays and a telemetry dashboard." }, // private: no GitHub link
  "rest-in-pieces": { url: "https://github.com/spxis/rest-in-pieces" },
};
// Used in place of the repository's own description.
const DESCRIPTIONS = {
  "tatemono-towers": "Real towers and buildings, drawn to scale as 3D models and SVG, from the Eiffel Tower to Burj Khalifa.",
  "ikimono-animals": "Animals in 3D that move: fish, sharks, whales, penguins, crabs, birds and pets, each with sourced facts.",
  "hito-people": "Moving 3D people of every age, with faces, clothes and habits of their own: visitors, crowds, swimmers and divers.",
  "tsumiki-bricks": "Toy bricks in 3D: animals, houses, trees and boats built brick by brick, and any picture made in bricks.",
  "fune-ships": "Real ships in 3D, in metres and with sourced facts: cruise liners, the Titanic, a ferry and the ships rockets land on.",
  "koyomi-calendars": "Calendar pages as SVG: a day as an icon in many original designs, light and dark, or a whole month as a poster or desk pad.",
  "hoshi-stars": "A sky chart and star data: the stars you can see without a telescope, the 88 constellations and the Messier objects.",
  itsutsu: "Board games on one engine, from Gomoku and Othello to Go and checkers, with puzzles beside them.",
  "meigen-sports": "Source-verified sports quotations and dated events in sports history, as typed data you can read offline.",
  "fuda-cards": "Collectible card frames for the web, with true thickness, stacks, wear and a binder, as two web components.",
  "hako-devices": "Line drawings and 3D views of computers, to drop into a page and assemble from parts.",
  kinshu: "Currency identity, minor units, cash breakdowns and the places where each currency is legal tender.",
  "sumilabu-client": "A client for the SumiLabu ticket board and telemetry.",
  kirimoji: "Splits Japanese text into words, with readings, furigana and dictionary forms.",
  dokokana: "Finds a Japanese name however it is typed, in kanji, kana or Latin letters, typing mistakes included.",
  darekana: "Looks up a Japanese family name: its readings, what its characters mean, its crests and its people.",
  korasiku: "Finds every place where any of thousands of names or terms appears in a text, also when misspelled.",
  ludishtein: "Did you mean? Finds the closest word in a list, the near-duplicates, and how alike two strings are.",
};
// The works that are not in the family's list, and the one it still writes as its slug.
const TITLES = { "address-plus": "Address Plus", asanova: "Asanova", darekana: "Darekana", dokokana: "Dokokana", dotastra: "Dotastra", itsutsu: "Itsutsu", kamokamo: "KamoKamo", "kamon-font": "Kamon Font", "kazoku-ui": "Kazoku UI", kirimoji: "Kirimoji", korasiku: "Korasiku", ludishtein: "Ludishtein", "michroma-jp": "Microma JP", "moji-editor": "Moji Editor", "tatemono-towers": "Tatemono Towers", "fune-ships": "Fune Ships", "hito-people": "Hito People", "ikimono-animals": "Ikimono Animals", "tsumiki-bricks": "Tsumiki Bricks", sumilabu: "SumiLabu", "sumilabu-client": "SumiLabu Client" };
const NON_NPM = new Set(["itsutsu", "kamokamo", "sumilabu"]);
const LIVE = { itsutsu: "https://itsutsu.com", kamokamo: "https://kamokamo.app", sumilabu: "https://sumilabu.com" };

const placed = new Set();
const groups = GROUPS.map(([id, names]) => ({
  id,
  works: Object.entries(names)
    .map(([name, word]) => {
      const repo = repos.find((r) => r.name === name) ?? UNLISTED[name];
      if (!repo) throw new Error("no repository for: " + name);
      placed.add(name);
      const title = TITLES[name] ?? FAMILY.find((one) => one.id === name)?.name;
      if (!title) throw new Error("no title for: " + name);
      const npm = onNpm.get(name);
      const exhibit = EXHIBITS[name] ?? { word: word ? { ja: word[0], en: word[1], reading: word[2] } : null, description: DESCRIPTIONS[name] ?? repo.description ?? "" };
      const demo = npm?.homepage && /^https:\/\/[^/]+\.github\.io\//.test(npm.homepage) ? npm.homepage : "";
      return { name, title, ...exhibit, demo: repo.homepageUrl || demo, site: LIVE[name] ?? "", npm: npm ? `https://www.npmjs.com/package/${scope}${name}` : "", github: repo.url, ...(NON_NPM.has(name) ? { nonNpm: true } : {}) };
    }),
}));
const missed = repos.filter((r) => !placed.has(r.name)).map((r) => r.name);
if (missed.length) throw new Error("no group for: " + missed.join(", "));
writeFileSync(new URL("../../../src/concepts/2/works.ts", import.meta.url), `// Written by scripts/make-works.mjs. Do not edit by hand.\nimport type { Work } from "./data/schema.js";\nconst works: { id: string; works: Work[] }[] = ${JSON.stringify(groups, null, 1)};\nexport default works;\n`);
console.log(groups.map((g) => `${g.id}: ${g.works.length}`).join(", "), "| not on npm:", groups.flatMap((g) => g.works).filter((w) => !w.npm).map((w) => w.name).join(", "));
