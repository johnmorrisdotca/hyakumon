const works = [
    {
        "id": "games",
        "works": [
            {
                "name": "itsutsu",
                "title": "Itsutsu",
                "word": {
                    "ja": "五つ",
                    "en": "five",
                    "reading": "いつつ"
                },
                "description": "Board games on one engine, from Gomoku and Othello to Go and checkers, with puzzles beside them.",
                "demo": "",
                "site": "https://itsutsu.com",
                "npm": "",
                "github": "https://github.com/johnmorrisdotca/itsutsu",
                "nonNpm": true
            },
            {
                "name": "toranpu",
                "title": "Toranpu",
                "word": {
                    "ja": "トランプ",
                    "en": "playing cards"
                },
                "description": "Playing cards and eleven card games with computer players, for JavaScript and TypeScript: Hearts, Spades, Euchre, Cribbage, Oh Hell, Crazy Eights, Go Fish, Big Two, President, Gin Rummy and War, plus solitaires. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/toranpu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/toranpu",
                "github": "https://github.com/johnmorrisdotca/toranpu"
            },
            {
                "name": "hitotsu",
                "title": "Hitotsu",
                "word": {
                    "ja": "一つ",
                    "en": "one",
                    "reading": "ひとつ"
                },
                "description": "Hitotsu, a colour-card shedding game for two to eight: the familiar play, the popular house rules as options, a computer player, a table for several devices, and its own deck. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/hitotsu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hitotsu",
                "github": "https://github.com/johnmorrisdotca/hitotsu"
            },
            {
                "name": "narabe",
                "title": "Narabe",
                "word": {
                    "ja": "並べ",
                    "en": "line them up",
                    "reading": "ならべ"
                },
                "description": "One rules engine for forty-eight abstract board games: gomoku and renju, Connect Four, tic-tac-toe, Reversi, Hex, Go, Halma, Chinese Checkers, checkers and five draughts rule sets. Pure TypeScript, every move a new state, no dependencies.",
                "demo": "https://johnmorrisdotca.github.io/narabe/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/narabe",
                "github": "https://github.com/johnmorrisdotca/narabe"
            },
            {
                "name": "sugoroku",
                "title": "Sugoroku",
                "word": {
                    "ja": "双六",
                    "en": "backgammon",
                    "reading": "すごろく"
                },
                "description": "Sugoroku, backgammon and its variants for JavaScript and TypeScript: the rules, the doubling cube, match play, Long Gammon, Nackgammon and more, replayable games as text, a computer player, and an SVG board for any page. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/sugoroku/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/sugoroku",
                "github": "https://github.com/johnmorrisdotca/sugoroku"
            },
            {
                "name": "domino",
                "title": "Domino",
                "word": {
                    "ja": "ドミノ",
                    "en": "dominoes"
                },
                "description": "Dominoes for JavaScript and TypeScript: double-nine to double-fifteen sets and the full rules of Mexican Train for two to eight, with a computer player, seeded deals, English and Japanese words, and a command line. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/domino/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/domino",
                "github": "https://github.com/johnmorrisdotca/domino"
            },
            {
                "name": "jarajara",
                "title": "Jarajara",
                "word": {
                    "ja": "ジャラジャラ",
                    "en": "the clatter of tiles"
                },
                "description": "Jarajara, mahjong tiles for JavaScript and TypeScript: the 144-tile set drawn as SVG, stacked layouts, free-tile and matching rules, and Awase, the matching solitaire, alone or at a table of two to four. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/jarajara/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/jarajara",
                "github": "https://github.com/johnmorrisdotca/jarajara"
            },
            {
                "name": "gunjin",
                "title": "Gunjin",
                "word": {
                    "ja": "軍人",
                    "en": "soldier",
                    "reading": "ぐんじん"
                },
                "description": "Five hidden-rank strategy board games with immutable TypeScript engines and an English and Japanese pass-the-device player. Zero runtime dependencies.",
                "demo": "https://johnmorrisdotca.github.io/gunjin/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/gunjin",
                "github": "https://github.com/johnmorrisdotca/gunjin"
            },
            {
                "name": "tenka",
                "title": "Tenka",
                "word": {
                    "ja": "天下",
                    "en": "the whole realm",
                    "reading": "てんか"
                },
                "description": "World conquest board game engine for two to six, in the manner of Risk: seeded TypeScript rules on a map of the real world, dice battles, cards, a computer player, saved games, and an SVG map and playable table. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/tenka/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tenka",
                "github": "https://github.com/johnmorrisdotca/tenka"
            },
            {
                "name": "kumimoji",
                "title": "Kumimoji",
                "word": {
                    "ja": "組み文字",
                    "en": "letters put together",
                    "reading": "くみもじ"
                },
                "description": "Crossword tile race: each player builds a crossword from a bag of letter tiles, in English or Japanese kana, alone against the clock or at a table of two to eight. Seeded deals, a computer player and a playable table. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kumimoji/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kumimoji",
                "github": "https://github.com/johnmorrisdotca/kumimoji"
            },
            {
                "name": "kotoba",
                "title": "Kotoba",
                "word": {
                    "ja": "言葉",
                    "en": "words",
                    "reading": "ことば"
                },
                "description": "Word lists and word-game rules for JavaScript and TypeScript: English, French, German and Japanese (kana) dictionaries, guess marking, scoring, romaji input, a word of the day, and a word game for any page. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kotoba/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kotoba",
                "github": "https://github.com/johnmorrisdotca/kotoba"
            }
        ]
    },
    {
        "id": "puzzles",
        "works": [
            {
                "name": "tsunagi",
                "title": "Tsunagi",
                "word": {
                    "ja": "繋ぎ",
                    "en": "joining",
                    "reading": "つなぎ"
                },
                "description": "Tsunagi, a line-joining logic puzzle (Flow-style number link) for JavaScript and TypeScript: 2,368 hand-checked levels with one answer each, a solver, a seeded generator, walls, bridges, portals, hexagons and an SVG board. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/tsunagi/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tsunagi",
                "github": "https://github.com/johnmorrisdotca/tsunagi"
            },
            {
                "name": "suido",
                "title": "Suido",
                "word": {
                    "ja": "水道",
                    "en": "water pipes",
                    "reading": "すいどう"
                },
                "description": "Suido, a pipe puzzle for JavaScript and TypeScript: turn the pieces until the water reaches every drain. 3,520 fixed levels with one answer each, a solver, a seeded generator, and an SVG board played by tap, mouse and keyboard. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/suido/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/suido",
                "github": "https://github.com/johnmorrisdotca/suido"
            },
            {
                "name": "kazu",
                "title": "Kazu",
                "word": {
                    "ja": "数",
                    "en": "numbers",
                    "reading": "かず"
                },
                "description": "Grid number and logic puzzles for JavaScript and TypeScript: Sudoku and its variants, Futoshiki, Skyscrapers, Kakuro, Slitherlink, Nurikabe and more. Typed engines, checked puzzles, SVG boards and bilingual players. Zero runtime dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kazu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kazu",
                "github": "https://github.com/johnmorrisdotca/kazu"
            },
            {
                "name": "meikyuu",
                "title": "Meikyuu",
                "word": {
                    "ja": "迷宮",
                    "en": "maze",
                    "reading": "めいきゅう"
                },
                "description": "Meikyuu 迷宮, mazes for JavaScript and TypeScript: squares, hexagons, triangles, circles and cut-out shapes, even a cube or a globe, made by seven algorithms from a seed and drawn through with a finger or the mouse. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/meikyuu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/meikyuu",
                "github": "https://github.com/johnmorrisdotca/meikyuu"
            },
            {
                "name": "jirai",
                "title": "Jirai",
                "word": {
                    "ja": "地雷",
                    "en": "land mine",
                    "reading": "じらい"
                },
                "description": "Minesweeper on square, orthogonal, hexagonal and wraparound boards: four levels up to extra-hard, seeded games, a safe opening, verified no-guess boards, explained hints and a playable board for any page. Zero runtime dependencies.",
                "demo": "https://johnmorrisdotca.github.io/jirai/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/jirai",
                "github": "https://github.com/johnmorrisdotca/jirai"
            },
            {
                "name": "tobiishi",
                "title": "Tobiishi",
                "word": {
                    "ja": "飛び石",
                    "en": "stepping stones",
                    "reading": "とびいし"
                },
                "description": "Peg solitaire on nine classic, shaped, wide and tall boards. Immutable engine, seeded solvable challenges, configurable materials, SVG drawing and accessible English/Japanese play. Zero runtime dependencies.",
                "demo": "https://johnmorrisdotca.github.io/tobiishi/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tobiishi",
                "github": "https://github.com/johnmorrisdotca/tobiishi"
            },
            {
                "name": "karakuri",
                "title": "Karakuri",
                "word": {
                    "ja": "からくり",
                    "en": "contraptions"
                },
                "description": "Karakuri からくり, eight hyper-casual puzzle games for JavaScript and TypeScript, played by finger or mouse in any page: draw a shield, pull pins, cut ropes, slide blocks, pour tubes and more. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/karakuri/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/karakuri",
                "github": "https://github.com/johnmorrisdotca/karakuri"
            },
            {
                "name": "houseki",
                "title": "Houseki",
                "word": {
                    "ja": "宝石",
                    "en": "gems",
                    "reading": "ほうせき"
                },
                "description": "Houseki 宝石: four original gem and stone puzzle games, Falling Triplets, Colour Chains, Stone Collapse and Gem Swap, as immutable seeded engines with 300 graded levels, plus experimental Magnetic Blocks. English and Japanese. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/houseki/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/houseki",
                "github": "https://github.com/johnmorrisdotca/houseki"
            },
            {
                "name": "kyuubu",
                "title": "Kyuubu",
                "word": {
                    "ja": "キューブ",
                    "en": "cube"
                },
                "description": "Turning cube for the browser: a 3D twisty-puzzle cube from 2×2 to 7×7 in plain CSS 3D. Drag, touch, keys or notation; replay world record solves; scrambles, a solve guide, a command line, React, Vue, Svelte, Angular or plain HTML. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kyuubu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kyuubu",
                "github": "https://github.com/johnmorrisdotca/kyuubu"
            }
        ]
    },
    {
        "id": "dice",
        "works": [
            {
                "name": "korokoro",
                "title": "Korokoro",
                "word": {
                    "ja": "コロコロ",
                    "en": "rolling"
                },
                "description": "Dice roller and dice notation parser with exact odds: any die from d4 to d1000, custom and loaded dice, pools, and game presets from Yahtzee to craps. A typed API, a command line and a dice tray for any framework. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/korokoro/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/korokoro",
                "github": "https://github.com/johnmorrisdotca/korokoro"
            },
            {
                "name": "tane",
                "title": "Tane",
                "word": {
                    "ja": "種",
                    "en": "seed",
                    "reading": "たね"
                },
                "description": "Seeded random number generator (PRNG) for JavaScript and TypeScript: one seed, the same numbers in every browser and on every server. Shuffle, pick, sample, weighted choice, daily seeds and saved positions. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/tane/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tane",
                "github": "https://github.com/johnmorrisdotca/tane"
            }
        ]
    },
    {
        "id": "japanese",
        "works": [
            {
                "name": "jisho",
                "title": "Jisho",
                "word": {
                    "ja": "辞書",
                    "en": "dictionary",
                    "reading": "じしょ"
                },
                "description": "Jisho 辞書 — Japanese word and kanji data for JavaScript: look words up by reading or written form, a few kilobytes at a time, nothing unfit for children in the default files; grades, JLPT levels, readings and look-alikes of 2,999 kanji.",
                "demo": "https://johnmorrisdotca.github.io/jisho/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/jisho",
                "github": "https://github.com/johnmorrisdotca/jisho"
            },
            {
                "name": "bushu",
                "title": "Bushu",
                "word": {
                    "ja": "部首",
                    "en": "kanji radicals",
                    "reading": "ぶしゅ"
                },
                "description": "Bushu 部首, find a kanji by the parts it is made of: choose radicals and get every kanji that holds them all. The 253 radicals and their 6,355 kanji from RADKFILE, and a radical picker for any page, in English and Japanese. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/bushu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/bushu",
                "github": "https://github.com/johnmorrisdotca/bushu"
            },
            {
                "name": "hikidashi",
                "title": "Hikidashi",
                "word": {
                    "ja": "引き出し",
                    "en": "a drawer",
                    "reading": "ひきだし"
                },
                "description": "Hikidashi 引き出し, a drawer of small Japanese text tools: era dates, kanji numerals both ways, dictionary forms of conjugated words, readings shared over kanji, words pulled from pasted text, and sentence difficulty. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/hikidashi/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hikidashi",
                "github": "https://github.com/johnmorrisdotca/hikidashi"
            },
            {
                "name": "nanori",
                "title": "Nanori",
                "word": {
                    "ja": "名乗り",
                    "reading": "なのり"
                },
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/nanori/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/nanori",
                "github": "https://github.com/johnmorrisdotca/nanori"
            },
            {
                "name": "kirimoji",
                "title": "Kirimoji",
                "word": {
                    "ja": "切り文字",
                    "en": "cut-out letters",
                    "reading": "きりもじ"
                },
                "description": "Splits Japanese text into words, with readings, furigana and dictionary forms.",
                "demo": "https://johnmorrisdotca.github.io/kirimoji/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kirimoji",
                "github": "https://github.com/johnmorrisdotca/kirimoji"
            },
            {
                "name": "dokokana",
                "title": "Dokokana",
                "word": {
                    "ja": "どこかな",
                    "en": "where could it be?"
                },
                "description": "Finds a Japanese name however it is typed, in kanji, kana or Latin letters, typing mistakes included.",
                "demo": "https://johnmorrisdotca.github.io/dokokana/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/dokokana",
                "github": "https://github.com/johnmorrisdotca/dokokana"
            },
            {
                "name": "darekana",
                "title": "Darekana",
                "word": {
                    "ja": "誰かな",
                    "en": "I wonder who it is",
                    "reading": "だれかな"
                },
                "description": "Looks up a Japanese family name: its readings, what its characters mean, its crests and its people.",
                "demo": "https://johnmorrisdotca.github.io/darekana/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/darekana",
                "github": "https://github.com/johnmorrisdotca/darekana"
            }
        ]
    },
    {
        "id": "crests",
        "works": [
            {
                "name": "kamon-crests",
                "title": "Kamon Crests",
                "word": {
                    "ja": "家紋",
                    "en": "family crests",
                    "reading": "かもん"
                },
                "description": "Japanese family crests (家紋) as SVG, drawn by compass and ruler, step by step. Searchable parts, zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kamon-crests/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kamon-crests",
                "github": "https://github.com/johnmorrisdotca/kamon-crests"
            }
        ]
    },
    {
        "id": "world",
        "works": [
            {
                "name": "chizu",
                "title": "Chizu",
                "word": {
                    "ja": "地図",
                    "en": "map",
                    "reading": "ちず"
                },
                "description": "Chizu 地図, maps for JavaScript and TypeScript: the world and 31 countries' regions from Natural Earth, named in English and Japanese, with zoom, insets, quiz helpers and a callout placer. Drawn as SVG in any page. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/chizu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/chizu",
                "github": "https://github.com/johnmorrisdotca/chizu"
            },
            {
                "name": "hata",
                "title": "Hata",
                "word": {
                    "ja": "旗",
                    "en": "flag",
                    "reading": "はた"
                },
                "description": "Hata 旗 — Country and region flags as SVG: every country, Japan's prefectures, Canada's provinces and the US states, at true proportions, keyed by ISO 3166 code.",
                "demo": "https://johnmorrisdotca.github.io/hata/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hata",
                "github": "https://github.com/johnmorrisdotca/hata"
            },
            {
                "name": "kuni",
                "title": "Kuni",
                "word": {
                    "ja": "国",
                    "en": "country",
                    "reading": "くに"
                },
                "description": "Kuni 国: every country and its states, provinces and prefectures, with ISO 3166 codes and names in English and Japanese. A typed, zero-dependency dataset from Unicode CLDR and Wikidata, loaded one country at a time.",
                "demo": "https://johnmorrisdotca.github.io/kuni/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kuni",
                "github": "https://github.com/johnmorrisdotca/kuni"
            },
            {
                "name": "address-plus",
                "title": "Address Plus",
                "word": null,
                "description": "Parse, validate, format and compare US, Canadian and Japanese addresses in TypeScript. A drop-in for parse-address, with postal code to region lookups and a demo in the browser.",
                "demo": "https://johnmorrisdotca.github.io/address-plus/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/address-plus",
                "github": "https://github.com/johnmorrisdotca/address-plus"
            },
            {
                "name": "tatemono-towers",
                "title": "Tatemono Towers",
                "word": {
                    "ja": "建物",
                    "en": "a building",
                    "reading": "たてもの"
                },
                "description": "Real towers and buildings, drawn to scale as 3D models and SVG, from the Eiffel Tower to Burj Khalifa.",
                "demo": "https://johnmorrisdotca.github.io/tatemono-towers/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tatemono-towers",
                "github": "https://github.com/johnmorrisdotca/tatemono-towers"
            },
            {
                "name": "fune-ships",
                "title": "Fune Ships",
                "word": {
                    "ja": "船",
                    "en": "a ship",
                    "reading": "ふね"
                },
                "description": "Real ships in 3D, in metres and with sourced facts: cruise liners, the Titanic, a ferry and the ships rockets land on.",
                "demo": "https://johnmorrisdotca.github.io/fune-ships/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/fune-ships",
                "github": "https://github.com/johnmorrisdotca/fune-ships"
            },
            {
                "name": "ikimono-animals",
                "title": "Ikimono Animals",
                "word": {
                    "ja": "生き物",
                    "en": "living things",
                    "reading": "いきもの"
                },
                "description": "Animals in 3D that move: fish, sharks, whales, penguins, crabs, birds and pets, each with sourced facts.",
                "demo": "https://johnmorrisdotca.github.io/ikimono-animals/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/ikimono-animals",
                "github": "https://github.com/johnmorrisdotca/ikimono-animals"
            },
            {
                "name": "hito-people",
                "title": "Hito People",
                "word": {
                    "ja": "人",
                    "en": "a person",
                    "reading": "ひと"
                },
                "description": "Moving 3D people of every age, with faces, clothes and habits of their own: visitors, crowds, swimmers and divers.",
                "demo": "https://johnmorrisdotca.github.io/hito-people/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hito-people",
                "github": "https://github.com/johnmorrisdotca/hito-people"
            },
            {
                "name": "tsumiki-bricks",
                "title": "Tsumiki Bricks",
                "word": {
                    "ja": "積み木",
                    "en": "building blocks",
                    "reading": "つみき"
                },
                "description": "Toy bricks in 3D: animals, houses, trees and boats built brick by brick, and any picture made in bricks.",
                "demo": "https://johnmorrisdotca.github.io/tsumiki-bricks/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/tsumiki-bricks",
                "github": "https://github.com/johnmorrisdotca/tsumiki-bricks"
            }
        ]
    },
    {
        "id": "money",
        "works": [
            {
                "name": "kamokamo",
                "title": "KamoKamo",
                "word": null,
                "description": "Play-money prediction markets and stocks. Private beta.",
                "demo": "",
                "site": "https://kamokamo.app",
                "npm": "",
                "github": "",
                "nonNpm": true
            },
            {
                "name": "kinshu",
                "title": "Kinshu",
                "word": null,
                "description": "Currency identity, minor units, cash breakdowns and the places where each currency is legal tender.",
                "demo": "https://johnmorrisdotca.github.io/kinshu/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kinshu",
                "github": "https://github.com/johnmorrisdotca/kinshu"
            }
        ]
    },
    {
        "id": "space",
        "works": [
            {
                "name": "chikyu-earth",
                "title": "Chikyu Earth",
                "word": {
                    "ja": "地球",
                    "en": "the Earth",
                    "reading": "ちきゅう"
                },
                "description": "A line-drawn globe with country outlines, shared view controls, and Earth-rate rotation.",
                "demo": "https://johnmorrisdotca.github.io/chikyu-earth/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/chikyu-earth",
                "github": "https://github.com/johnmorrisdotca/chikyu-earth"
            },
            {
                "name": "wakusei-planets",
                "title": "Wakusei Planets",
                "word": {
                    "ja": "惑星",
                    "en": "planets",
                    "reading": "わくせい"
                },
                "description": "Wakusei Planets 惑星 — The Sun, planets and moons for the web: line drawings, shaded drawings and painted maps",
                "demo": "https://johnmorrisdotca.github.io/wakusei-planets/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/wakusei-planets",
                "github": "https://github.com/johnmorrisdotca/wakusei-planets"
            },
            {
                "name": "hoshi-stars",
                "title": "Hoshi Stars",
                "word": {
                    "ja": "星",
                    "en": "stars",
                    "reading": "ほし"
                },
                "description": "A sky chart and star data: the stars you can see without a telescope, the 88 constellations and the Messier objects.",
                "demo": "https://johnmorrisdotca.github.io/hoshi-stars/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hoshi-stars",
                "github": "https://github.com/johnmorrisdotca/hoshi-stars"
            },
            {
                "name": "uchusen-rockets",
                "title": "Uchusen Rockets",
                "word": {
                    "ja": "宇宙船",
                    "en": "spaceship",
                    "reading": "うちゅうせん"
                },
                "description": "Rockets as line drawings and 3D views: Starship, Falcon, Dragon and more, from published sizes. No logos.",
                "demo": "https://johnmorrisdotca.github.io/uchusen-rockets/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/uchusen-rockets",
                "github": "https://github.com/johnmorrisdotca/uchusen-rockets"
            }
        ]
    },
    {
        "id": "sports",
        "works": [
            {
                "name": "taisen-brackets",
                "title": "Taisen Brackets",
                "word": {
                    "ja": "対戦",
                    "en": "a match",
                    "reading": "たいせん"
                },
                "description": "Taisen Brackets 対戦 — Knockout brackets as SVG: games, best-of series, two legs, replays, byes and third-place matches drawn as a bracket for the NHL, NBA, MLB, NFL, CFL, MLS and the World Cup. English, French, Japanese, Spanish, German. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/taisen-brackets/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/taisen-brackets",
                "github": "https://github.com/johnmorrisdotca/taisen-brackets"
            },
            {
                "name": "kyogijo-stadiums",
                "title": "Kyogijo Stadiums",
                "word": {
                    "ja": "競技場",
                    "en": "stadium",
                    "reading": "きょうぎじょう"
                },
                "description": "Kyogijo 競技場, sports surfaces as SVG, drawn to scale: NFL, CFL and IFAF fields, an NHL rink, an NBA court and every MLB and NPB ballpark, with each team and the score on them. Wide or tall, light and dark. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kyogijo-stadiums/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kyogijo-stadiums",
                "github": "https://github.com/johnmorrisdotca/kyogijo-stadiums"
            },
            {
                "name": "dougu-sports",
                "title": "Dougu Sports",
                "word": {
                    "ja": "道具",
                    "en": "gear",
                    "reading": "どうぐ"
                },
                "description": "Sports emblems as SVG strings: trophies, medals, crests, every ball and piece of gear for 33 sports, with optional 3D turning. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/dougu-sports/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/dougu-sports",
                "github": "https://github.com/johnmorrisdotca/dougu-sports"
            },
            {
                "name": "senshu-jerseys",
                "title": "Senshu Jerseys",
                "word": {
                    "ja": "選手",
                    "en": "athlete",
                    "reading": "せんしゅ"
                },
                "description": "Senshu Jerseys 選手 — Sports jerseys and judogi as SVG for JavaScript: jerseys, kits, caps, helmets, banners and judogi, with optional turning. Zero dependencies.",
                "demo": "https://johnmorrisdotca.github.io/senshu-jerseys/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/senshu-jerseys",
                "github": "https://github.com/johnmorrisdotca/senshu-jerseys"
            },
            {
                "name": "meigen-sports",
                "title": "Meigen Sports",
                "word": {
                    "ja": "名言",
                    "en": "famous words",
                    "reading": "めいげん"
                },
                "description": "Source-verified sports quotations and dated events in sports history, as typed data you can read offline.",
                "demo": "https://johnmorrisdotca.github.io/meigen-sports/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/meigen-sports",
                "github": "https://github.com/johnmorrisdotca/meigen-sports"
            }
        ]
    },
    {
        "id": "pictures",
        "works": [
            {
                "name": "koyomi-calendars",
                "title": "Koyomi Calendars",
                "word": {
                    "ja": "暦",
                    "en": "calendar",
                    "reading": "こよみ"
                },
                "description": "Calendar pages as SVG: a day as an icon in many original designs, light and dark, or a whole month as a poster or desk pad.",
                "demo": "https://johnmorrisdotca.github.io/koyomi-calendars/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/koyomi-calendars",
                "github": "https://github.com/johnmorrisdotca/koyomi-calendars"
            },
            {
                "name": "hako-devices",
                "title": "Hako Devices",
                "word": {
                    "ja": "箱",
                    "en": "box",
                    "reading": "はこ"
                },
                "description": "Line drawings and 3D views of computers, to drop into a page and assemble from parts.",
                "demo": "https://johnmorrisdotca.github.io/hako-devices/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/hako-devices",
                "github": "https://github.com/johnmorrisdotca/hako-devices"
            },
            {
                "name": "fuda-cards",
                "title": "Fuda Cards",
                "word": {
                    "ja": "札",
                    "en": "cards",
                    "reading": "ふだ"
                },
                "description": "Collectible card frames for the web, with true thickness, stacks, wear and a binder, as two web components.",
                "demo": "https://johnmorrisdotca.github.io/fuda-cards/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/fuda-cards",
                "github": "https://github.com/johnmorrisdotca/fuda-cards"
            },
            {
                "name": "kazoku-ui",
                "title": "Kazoku UI",
                "word": {
                    "ja": "家族",
                    "en": "family",
                    "reading": "かぞく"
                },
                "description": "Shared UI for the johnmorrisdotca package family: 3D view controls, picture-tile pickers, theme and language switches, save buttons, address state. No third-party dependencies.",
                "demo": "https://johnmorrisdotca.github.io/kazoku-ui/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kazoku-ui",
                "github": "https://github.com/johnmorrisdotca/kazoku-ui"
            }
        ]
    },
    {
        "id": "tools",
        "works": [
            {
                "name": "sumilabu-client",
                "title": "SumiLabu Client",
                "word": null,
                "description": "A client for the SumiLabu ticket board and telemetry.",
                "demo": "https://johnmorrisdotca.github.io/sumilabu-client/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/sumilabu-client",
                "github": "https://github.com/johnmorrisdotca/sumilabu-client"
            },
            {
                "name": "sumilabu",
                "title": "SumiLabu",
                "word": null,
                "description": "Firmware for small displays and a telemetry dashboard.",
                "demo": "",
                "site": "https://sumilabu.com",
                "npm": "",
                "github": "",
                "nonNpm": true
            },
            {
                "name": "rest-in-pieces",
                "title": "REST in Pieces",
                "word": {
                    "ja": "レスト・イン・ピーシーズ"
                },
                "localized": true,
                "demo": "https://spxis.github.io/rest-in-pieces/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/rest-in-pieces",
                "github": "https://github.com/spxis/rest-in-pieces"
            },
            {
                "name": "ludishtein",
                "title": "Ludishtein",
                "word": null,
                "description": "Did you mean? Finds the closest word in a list, the near-duplicates, and how alike two strings are.",
                "demo": "https://johnmorrisdotca.github.io/ludishtein/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/ludishtein",
                "github": "https://github.com/johnmorrisdotca/ludishtein"
            },
            {
                "name": "korasiku",
                "title": "Korasiku",
                "word": null,
                "description": "Finds every place where any of thousands of names or terms appears in a text, also when misspelled.",
                "demo": "https://johnmorrisdotca.github.io/korasiku/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/korasiku",
                "github": "https://github.com/johnmorrisdotca/korasiku"
            }
        ]
    },
    {
        "id": "fonts",
        "works": [
            {
                "name": "michroma-jp",
                "title": "Microma JP",
                "word": null,
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/michroma-jp/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/michroma-jp",
                "github": "https://github.com/johnmorrisdotca/michroma-jp"
            },
            {
                "name": "asanova",
                "title": "Asanova",
                "word": null,
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/asanova/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/asanova",
                "github": "https://github.com/johnmorrisdotca/asanova"
            },
            {
                "name": "dotastra",
                "title": "Dotastra",
                "word": null,
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/dotastra/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/dotastra",
                "github": "https://github.com/johnmorrisdotca/dotastra"
            },
            {
                "name": "kamon-font",
                "title": "Kamon Font",
                "word": {
                    "ja": "家紋フォント",
                    "reading": "かもんフォント"
                },
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/kamon-font/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/kamon-font",
                "github": "https://github.com/johnmorrisdotca/kamon-font"
            },
            {
                "name": "moji-editor",
                "title": "Moji Editor",
                "word": {
                    "ja": "文字",
                    "reading": "もじ"
                },
                "localized": true,
                "demo": "https://johnmorrisdotca.github.io/moji-editor/",
                "site": "",
                "npm": "https://www.npmjs.com/package/@johnmorrisdotca/moji-editor",
                "github": "https://github.com/johnmorrisdotca/moji-editor"
            }
        ]
    }
];
export default works;
