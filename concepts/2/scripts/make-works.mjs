// Writes the Other works catalogue from a repository list and the npm registry search response.
//   node concepts/2/scripts/make-works.mjs <repos.json> <registry-search.json>
import { readFileSync, writeFileSync } from "node:fs";

const [reposFile, registryFile] = process.argv.slice(2);
const scope = "@johnmorrisdotca/";
const onNpm = new Map(JSON.parse(readFileSync(registryFile, "utf8")).objects
  .map(({ package: entry }) => entry)
  .filter((entry) => entry.name.startsWith(scope))
  .map((entry) => [entry.name.slice(scope.length), entry.links]));
const SKIP = [".github", "johnmorrisdotca", "hotaru-releases"];
const repos = JSON.parse(readFileSync(reposFile, "utf8")).filter((r) => r.visibility === "PUBLIC" && !r.isArchived && !r.isFork && !SKIP.includes(r.name));

// Theme, then the Japanese word and gloss for each repository with one in its name.
const GROUPS = [
  ["japan", { "kamon-crests": ["家紋", "family crests"], jisho: ["辞書", "dictionary"], bushu: ["部首", "kanji radicals"], kotoba: ["言葉", "words"], kumimoji: ["組み文字", "letters put together"], hikidashi: ["引き出し", "a drawer"], "koyomi-calendars": ["暦", "calendar"], nanori: null }],
  ["space", { "chikyu-earth": ["地球", "the Earth"], "wakusei-planets": ["惑星", "planets"], "hoshi-stars": ["星", "stars"], "uchusen-rockets": ["宇宙船", "spaceship"] }],
  ["places", { chizu: ["地図", "map"], kuni: ["国", "country"], hata: ["旗", "flag"], "address-plus": null }],
  ["sports", { "kyogijo-stadiums": ["競技場", "stadium"], "senshu-jerseys": ["選手", "athlete"], "dougu-sports": ["道具", "gear"], "meigen-sports": ["名言", "famous words"], "taisen-brackets": ["対戦", "a match"] }],
  ["games", { itsutsu: ["五つ", "five"], narabe: ["並べ", "line them up"], toranpu: ["トランプ", "playing cards"], "fuda-cards": ["札", "cards"], hitotsu: ["一つ", "one"], domino: ["ドミノ", "dominoes"], jarajara: ["ジャラジャラ", "the clatter of tiles"], sugoroku: ["双六", "backgammon"], gunjin: ["軍人", "soldier"], tenka: ["天下", "the whole realm"], korokoro: ["コロコロ", "rolling"], kazu: ["数", "numbers"], meikyuu: ["迷宮", "maze"], suido: ["水道", "water pipes"], tsunagi: ["繋ぎ", "joining"], tobiishi: ["飛び石", "stepping stones"], jirai: ["地雷", "land mine"], kyuubu: ["キューブ", "cube"], houseki: ["宝石", "gems"], karakuri: ["からくり", "contraptions"] }],
  ["tools", { "kazoku-ui": ["家族", "family"], tane: ["種", "seed"], "hako-devices": ["箱", "box"], kinshu: null, sumilabu: null, "rest-in-pieces": null }],
];
const EXHIBITS = {
  nanori: { title: "Nanori", word: { ja: "名乗り" }, localized: true },
  "rest-in-pieces": { title: "REST in Pieces", word: { ja: "レスト・イン・ピーシーズ" }, localized: true },
};
const NON_NPM = new Set(["itsutsu", "kinshu", "sumilabu"]);
const LIVE = { itsutsu: "https://itsutsu.com", sumilabu: "https://sumilabu.com" };

const placed = new Set();
const groups = GROUPS.map(([id, names]) => ({
  id,
  works: Object.entries(names)
    .map(([name, word]) => {
      const repo = repos.find((r) => r.name === name);
      if (!repo) return null;
      placed.add(name);
      const npm = onNpm.get(name);
      const exhibit = EXHIBITS[name] ?? { word: word ? { ja: word[0], en: word[1] } : null, description: repo.description || "" };
      const demo = npm?.homepage && /^https:\/\/[^/]+\.github\.io\//.test(npm.homepage) ? npm.homepage : "";
      return { name, ...exhibit, demo: repo.homepageUrl || demo, site: LIVE[name] ?? "", npm: npm ? `https://www.npmjs.com/package/${scope}${name}` : "", github: repo.url, ...(NON_NPM.has(name) ? { nonNpm: true } : {}) };
    })
    .filter(Boolean),
}));
const missed = repos.filter((r) => !placed.has(r.name)).map((r) => r.name);
if (missed.length) throw new Error("no group for: " + missed.join(", "));
writeFileSync(new URL("../works.js", import.meta.url), `// Written by scripts/make-works.mjs. Do not edit by hand.\nexport default ${JSON.stringify(groups, null, 1)};\n`);
console.log(groups.map((g) => `${g.id}: ${g.works.length}`).join(", "), "| not on npm:", groups.flatMap((g) => g.works).filter((w) => !w.npm).map((w) => w.name).join(", "));
