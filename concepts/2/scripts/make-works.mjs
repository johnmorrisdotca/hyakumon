// Writes works.js: John Morris's other open-source projects, for the "Other works" page.
//   node scripts/make-works.mjs <repos.json from `gh repo list`> <file listing the names that are on npm, one a line, name first>
// The repositories, descriptions and links come from those two files. Only the grouping and the Japanese word behind each
// name are written here, and the Japanese is for review.
import { readFileSync, writeFileSync } from "node:fs";

const [reposFile, npmFile] = process.argv.slice(2);
const onNpm = new Set(readFileSync(npmFile, "utf8").split("\n").map((line) => line.split("\t")[0].trim()).filter(Boolean));
const SKIP = [".github", "johnmorrisdotca", "hotaru-releases"];
const repos = JSON.parse(readFileSync(reposFile, "utf8")).filter((r) => r.visibility === "PUBLIC" && !r.isArchived && !r.isFork && !SKIP.includes(r.name));

// theme, then for each repository the Japanese word in its name and what it means (left out where the name is not one)
const GROUPS = [
  ["japan", "Japan and its language", "日本とことば", { "kamon-crests": ["家紋", "family crests"], jisho: ["辞書", "dictionary"], bushu: ["部首", "kanji radicals"], kotoba: ["言葉", "words"], kumimoji: ["組み文字", "letters put together"], hikidashi: ["引き出し", "a drawer"], "koyomi-calendars": ["暦", "calendar"] }],
  ["space", "Space", "宇宙", { "chikyu-earth": ["地球", "the Earth"], "wakusei-planets": ["惑星", "planets"], "hoshi-stars": ["星", "stars"], "uchusen-rockets": ["宇宙船", "spaceship"] }],
  ["places", "Maps and places", "地図と国", { chizu: ["地図", "map"], kuni: ["国", "country"], hata: ["旗", "flag"], "address-plus": null }],
  ["sports", "Sports", "スポーツ", { "kyogijo-stadiums": ["競技場", "stadium"], "senshu-jerseys": ["選手", "athlete"], "dougu-sports": ["道具", "gear"], "meigen-sports": ["名言", "famous words"], "taisen-brackets": ["対戦", "a match"] }],
  ["games", "Games and puzzles", "ゲームとパズル", { itsutsu: ["五つ", "five"], narabe: ["並べ", "line them up"], toranpu: ["トランプ", "playing cards"], "fuda-cards": ["札", "cards"], hitotsu: ["一つ", "one"], domino: ["ドミノ", "dominoes"], jarajara: ["ジャラジャラ", "the clatter of tiles"], sugoroku: ["双六", "backgammon"], gunjin: ["軍人", "soldier"], tenka: ["天下", "the whole realm"], korokoro: ["コロコロ", "rolling"], kazu: ["数", "numbers"], meikyuu: ["迷宮", "maze"], suido: ["水道", "water pipes"], tsunagi: ["繋ぎ", "joining"], tobiishi: ["飛び石", "stepping stones"], jirai: ["地雷", "land mine"], kyuubu: ["キューブ", "cube"], houseki: ["宝石", "gems"], karakuri: ["からくり", "contraptions"] }],
  ["tools", "Tools and parts", "ツールと部品", { "kazoku-ui": ["家族", "family"], tane: ["種", "seed"], "hako-devices": ["箱", "box"], kinshu: null, sumilabu: null }],
];
const LIVE = { itsutsu: "https://itsutsu.com", sumilabu: "https://sumilabu.com" };

const placed = new Set();
const groups = GROUPS.map(([id, en, ja, names]) => ({
  id, en, ja,
  works: Object.entries(names)
    .map(([name, word]) => {
      const repo = repos.find((r) => r.name === name);
      if (!repo) return null;
      placed.add(name);
      return { name, word: word ? { ja: word[0], en: word[1] } : null, description: repo.description || "", demo: repo.homepageUrl || "", site: LIVE[name] ?? "", npm: onNpm.has(name) ? `https://www.npmjs.com/package/@johnmorrisdotca/${name}` : "", github: repo.url };
    })
    .filter(Boolean),
}));
const missed = repos.filter((r) => !placed.has(r.name)).map((r) => r.name);
if (missed.length) throw new Error("no group for: " + missed.join(", "));
writeFileSync(new URL("../works.js", import.meta.url), `// Written by scripts/make-works.mjs. Do not edit by hand.\nexport default ${JSON.stringify(groups, null, 1)};\n`);
console.log(groups.map((g) => `${g.en}: ${g.works.length}`).join(", "), "| not on npm:", groups.flatMap((g) => g.works).filter((w) => !w.npm).map((w) => w.name).join(", "));
