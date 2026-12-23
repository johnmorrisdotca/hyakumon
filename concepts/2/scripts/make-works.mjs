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
  "kamon-font", // until its first npm release
  "moji-editor", // until its first npm release
];
const repos = JSON.parse(readFileSync(reposFile, "utf8")).filter((r) => r.visibility === "PUBLIC" && !r.isArchived && !r.isFork && !SKIP.includes(r.name));

// Theme, then the Japanese word, English gloss and kana for each repository with a Japanese name.
// Readings use the matching written form and sense in JMdict. Narabe's reading comes from its own README.
const GROUPS = [
  ["japan", { "kamon-crests": ["家紋", "family crests", "かもん"], jisho: ["辞書", "dictionary", "じしょ"], bushu: ["部首", "kanji radicals", "ぶしゅ"], kotoba: ["言葉", "words", "ことば"], kumimoji: ["組み文字", "letters put together", "くみもじ"], hikidashi: ["引き出し", "a drawer", "ひきだし"], "koyomi-calendars": ["暦", "calendar", "こよみ"], nanori: null, "michroma-jp": null, asanova: null }],
  ["space", { "chikyu-earth": ["地球", "the Earth", "ちきゅう"], "wakusei-planets": ["惑星", "planets", "わくせい"], "hoshi-stars": ["星", "stars", "ほし"], "uchusen-rockets": ["宇宙船", "spaceship", "うちゅうせん"] }],
  ["places", { chizu: ["地図", "map", "ちず"], kuni: ["国", "country", "くに"], hata: ["旗", "flag", "はた"], "address-plus": null }],
  ["sports", { "kyogijo-stadiums": ["競技場", "stadium", "きょうぎじょう"], "senshu-jerseys": ["選手", "athlete", "せんしゅ"], "dougu-sports": ["道具", "gear", "どうぐ"], "meigen-sports": ["名言", "famous words", "めいげん"], "taisen-brackets": ["対戦", "a match", "たいせん"] }],
  ["games", { itsutsu: ["五つ", "five", "いつつ"], narabe: ["並べ", "line them up", "ならべ"], toranpu: ["トランプ", "playing cards"], "fuda-cards": ["札", "cards", "ふだ"], hitotsu: ["一つ", "one", "ひとつ"], domino: ["ドミノ", "dominoes"], jarajara: ["ジャラジャラ", "the clatter of tiles"], sugoroku: ["双六", "backgammon", "すごろく"], gunjin: ["軍人", "soldier", "ぐんじん"], tenka: ["天下", "the whole realm", "てんか"], korokoro: ["コロコロ", "rolling"], kazu: ["数", "numbers", "かず"], meikyuu: ["迷宮", "maze", "めいきゅう"], suido: ["水道", "water pipes", "すいどう"], tsunagi: ["繋ぎ", "joining", "つなぎ"], tobiishi: ["飛び石", "stepping stones", "とびいし"], jirai: ["地雷", "land mine", "じらい"], kyuubu: ["キューブ", "cube"], houseki: ["宝石", "gems", "ほうせき"], karakuri: ["からくり", "contraptions"] }],
  ["tools", { "kazoku-ui": ["家族", "family", "かぞく"], tane: ["種", "seed", "たね"], "hako-devices": ["箱", "box", "はこ"], kinshu: null, sumilabu: null, "sumilabu-client": null, "rest-in-pieces": null }],
];
const EXHIBITS = {
  nanori: { word: { ja: "名乗り", reading: "なのり" }, localized: true },
  "rest-in-pieces": { word: { ja: "レスト・イン・ピーシーズ" }, localized: true },
  "michroma-jp": { word: null, localized: true },
  asanova: { word: null, description: "A single-case display typeface for Latin letters, hiragana and katakana, in Regular and Bold." },
};
// Works whose repository is not in the public list: private, or under another account.
const UNLISTED = {
  sumilabu: { url: "https://github.com/johnmorrisdotca/sumilabu", description: "SumiLabu monorepo: firmware + telemetry dashboard" },
  "rest-in-pieces": { url: "https://github.com/spxis/rest-in-pieces" },
};
// Used in place of the repository's own description.
const DESCRIPTIONS = {
  "koyomi-calendars": "Calendar pages as SVG: a day as an icon in 18 original designs, light and dark, or a whole month as a poster or desk pad.",
  "hoshi-stars": "A sky chart and star data: the stars you can see without a telescope, the 88 constellations and the Messier objects.",
  itsutsu: "Board games on one engine, from Gomoku and Othello to Go and checkers, with puzzles beside them.",
  "meigen-sports": "Source-verified sports quotations and dated events in sports history, as typed data you can read offline.",
  "fuda-cards": "Collectible card frames for the web, with true thickness, stacks, wear and a binder, as two web components.",
  "hako-devices": "Line drawings and 3D views of computers, to drop into a page and assemble from parts.",
  kinshu: "Currency identity, minor units, cash breakdowns and the places where each currency is legal tender.",
  "sumilabu-client": "A client for the SumiLabu ticket board and telemetry.",
};
// The works that are not in the family's list, and the one it still writes as its slug.
const TITLES = { "address-plus": "Address Plus", asanova: "Asanova", itsutsu: "Itsutsu", "kazoku-ui": "Kazoku UI", "michroma-jp": "Microma JP", sumilabu: "SumiLabu", "sumilabu-client": "SumiLabu Client" };
const NON_NPM = new Set(["itsutsu", "sumilabu"]);
const LIVE = { itsutsu: "https://itsutsu.com", sumilabu: "https://sumilabu.com" };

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
