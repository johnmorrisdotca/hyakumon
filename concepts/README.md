# hyakumon.com: three concepts

> **John chose concept 2, The White Room.** Its second round (keys, the room index, the directory sign, the crest book, posters, photographs and wallpapers, the Tower of Complexity and the Hall of Samurai) is described in [`2/README.md`](2/README.md). The first round of all three is kept in `v1/`. Concept 3 was reworked once more after this file was written (a straight walk, a crest on every lantern, a finer print look) and then set aside; concept 1's entrance no longer shows the compass-width numbers.

Three working prototypes for the gallery site of `@johnmorrisdotca/kamon-crests`. Each has an entrance screen, a 3D walk with crests hung as artworks, a settings popover, a favourite mark on every crest and a "Sign in" placeholder. Each takes its look from a different Japanese period.

| | Concept | Period | The space | How you move |
| --- | --- | --- | --- | --- |
| 1 | The Golden Corridor 金の廊下 | Momoyama: a shogun's castle | A corridor of gold-leaf screens, one room for each family | Step bay by bay, turn to a wall |
| 2 | The White Room 白い展示室 | Shōwa modern: 1960s poster design | Square white galleries of eight framed works | Stand in the middle, look around, step up |
| 3 | The Lantern Road 灯の道 | Edo: ukiyo-e woodblock prints | A night road, a gate for each family, a lantern for each crest | Glide along the road; you turn to each lantern |

## View them

From the checkout root, install with `npm ci --prefix scripts` and build with `npm run --prefix scripts build`. The TypeScript sources under `src/concepts/` compile to the modules these pages already load.

```sh
python3 -m http.server 8477 --directory /Users/john/Projects/hyakumon/concepts/1   # http://localhost:8477
python3 -m http.server 8478 --directory /Users/john/Projects/hyakumon/concepts/2   # http://localhost:8478
python3 -m http.server 8479 --directory /Users/john/Projects/hyakumon/concepts/3   # http://localhost:8479
```

They need a network connection, because the crests are loaded from the package on jsDelivr. A link can open a family or a crest directly: `http://localhost:8477/#kiri/gosan-no-kiri`.

## What all three share

- **The real package.** `core.js` imports `animatedSvg`, `staticSvg`, `stepTimes`, `durationOf` and `stepCaption` from `@johnmorrisdotca/kamon-crests@0.37.0/dist/animate.js` and `crestSteps` from `dist/load.js`, both on jsDelivr at that exact version. A crest's construction is fetched only when you come near it. The step captions, in English and Japanese, are the package's own.
- **The whole catalogue.** `catalogue.json` (115 KB, 30 KB gzipped) is made from the package's manifest: 7 chapters, 147 families, 914 crests with their names. Every family can be visited in every concept, not just a sample.
- **The index.** One dialog: seven chapters as buttons in a row, the chapter's families as a register (mark, kanji, reading, English, count), and a search over names, readings and romaji. No fold-open sections. Its typographic rows take an idea from the Cireli Craft atlas (kanji, reading and gloss as one name block, chapters as buttons with counts) but not its layout or words.
- **Settings**, one popover: speed, guide lines, pen follows the lines (the package's `inkDraw`), step notes (off, English, Japanese, both), start when faced or when clicked, repeat, ink colour, paper colour. Kept in this browser.
- **Less motion.** With `prefers-reduced-motion`, the camera jumps instead of gliding, crests show finished, and doors and screens do not slide.
- **Favourites and sign-in.** A mark on each crest saves it to `localStorage`. The index has a Favourites button. "Sign in" opens a note that it is coming. No backend.
- **Hall of Samurai 侍の間.** The index of each concept has a dashed button for it, marked "later". It opens an empty page with one line. Nothing else is built.
- **Static.** HTML, CSS and compiled modules. The JavaScript is built from TypeScript. The browser loads the crest package directly. The 3D is CSS 3D transforms.
- **Every texture is made in code**: gradients, clip-paths, inline SVG paths and an SVG noise filter. No image files.

### Why CSS 3D and not three.js

The crests are SVG with CSS animation. In a CSS 3D scene a crest is a real element on the wall: it stays sharp at any distance and the package's animation plays as it is. In three.js each crest would be redrawn into a texture every frame, which costs CPU on a phone and blurs the lines.

## 1. The Golden Corridor 金の廊下

**The idea.** You enter through four gold-leaf sliding screens, which part. Behind them is a castle corridor. Each family of crests has its own room, named as palace rooms are: 桐の間, the Paulownia room. Crests hang as scrolls on both walls. Turn to one and it clears, then draws itself. At the end of the corridor two sliding doors carry the next family's crest; they slide open and you walk through.

**Period: Momoyama, the shogun's castle.** Gold-leaf walls with the seams of the leaf squares, soft gold clouds, ink-wash hills, black lacquer posts and beams, a coffered ceiling, vermilion for the seal and the main button. Scrolls are mounted on dark green brocade.

**Mood.** Palette: gold, lacquer black, vermilion, sumi on washi. Type: Mincho serif, the title set vertically. Materials: gold leaf, lacquer, polished boards. Sound: none built. Soft footsteps on boards and a door sliding would suit it, off by default.

**Navigation.**
- Desktop: arrow keys or WASD (turn left and right, step forward and back), N and P for the next and previous crest, Space to draw again, the wheel to walk, a click on a scroll or a door.
- Phone: swipe left or right to turn, up or down to walk, tap a scroll or door. A row of five buttons at the bottom; "Next crest 次の紋" is the easy path through a room.

**Scaling.** One room per family (147), each as long as the family needs: two crests a bay. Only the bays near you are drawn. The floor plan lists a chapter's rooms; a wing is a chapter.

**Trade-offs.**
- The richest and most "Japan" of the three, and the closest to John's brief of a hallway with paintings.
- The gold is strong. On a phone the corridor view is tall and narrow, so most of the time is spent facing one scroll.
- A family of 27 crests is a 14-bay corridor. "Next crest" makes that easy, but it is a long room.

## 2. The White Room 白い展示室

**The idea.** The entrance is an exhibition poster: a huge 百紋 in black, a red sun, and a crest drawing itself in the sun. The sun grows to fill the screen and you are in a white gallery. Eight crests hang framed on four walls, each with a wall label. Drag to look around; the view settles on the nearest work, which draws itself. Tap it to step closer. A doorway on the right leads to the next gallery, one on the left to the last.

**Period: Shōwa modern.** Japanese graphic design of the 1950s and 60s: a strict grid, heavy gothic type, flat colour, one red, big numerals. The gallery uses the same language for its signs and labels, and the family's kanji is painted large on the floor.

**Mood.** Palette: paper white, black, one red. Type: Hiragino Sans and Helvetica, heavy for titles. Materials: white plaster, pale concrete, black frames. Sound: none. This one should stay silent.

**Navigation.**
- Desktop: drag or use the wheel to turn, arrow keys for the previous and next work, up to step closer or go through a door, down to step back, click a work or a doorway.
- Phone: swipe to turn, and the view steps up to the work it settles on. Arrows at the ends of the bottom strip go from work to work, and on through the door.

**Scaling.** Eight works a gallery. A family with more has several galleries in a row (桔梗 1/3). 914 crests make about 200 galleries. Each has a number (014 桔梗), so a crest has an address (014-03) that could be printed or shared.

**Trade-offs.**
- The calmest, and the one where the crests are most plainly the art. The poster entrance is the strongest single image of the three.
- It is the least like a hallway: you turn in a room more than you walk.
- White rooms are less of a "wow" than gold or a night road, and many museums' sites look a little like this.

## 3. The Lantern Road 灯の道

**The idea.** The entrance is a woodblock print of a night road: moon, mountain, mist, a far gate, and one large paper lantern on which a crest draws itself. You then walk the road. A vermilion gate stands at the start of each family, with the family's name on its plaque. Beyond it, standing lanterns line both sides. As you reach one it lights, you turn to it, and its crest draws on the lit paper. Lanterns you have passed stay lit behind you.

**Period: Edo, ukiyo-e.** Prussian blue (ベロ藍) graded from a dark band at the top of the sky to a pale horizon, flat layered planes for mountain, hills and cedars, one dark keyline round every shape, a paper margin round the whole screen, red and yellow title slips set vertically, a round cinnabar seal, paper grain. No print is copied; the mountain, hills and gate are a few SVG paths.

**Mood.** Palette: Prussian blues, lamplight, vermilion, paper. Type: Mincho, bold in the title slips. Materials: paper, wood, stone. Sound: none built. Night insects and gravel underfoot would suit it, off by default.

**Navigation.**
- Desktop: the wheel or a drag walks the road and it settles at the next lantern. Arrow keys step lantern to lantern. Click a lantern to go to it.
- Phone: swipe up to walk on, down to go back. Arrows on the card do the same.
- "Stroll 散歩" walks by itself, waiting at each lantern until its crest is drawn.
- The slider under the card has one stop for each gate on the road, to jump along it.

**Scaling.** One road per chapter (7), one gate per family, one lantern per crest. The longest road, Plants, has 343 lanterns; only about fifteen are on the page at once, so length costs nothing. At the last gate the next road begins.

**Trade-offs.**
- The most atmospheric, and the best on a phone: one swipe, one lantern, and a tall lantern suits a tall screen.
- The most original of the three. Nobody else's crest site looks like this.
- You see one crest at a time, large. It is a walk, not a wall of crests, so comparing two side by side is not what it is for.
- It is a road, not a hallway. If "paintings on a wall" matters most, concept 1 is closer.

## Recommendation

**Concept 3, The Lantern Road**, with the floor-plan index it already has.

1. It makes the best first impression. The entrance reads as a Japanese print at a glance, and it does not look like any other site.
2. It works best on a phone, where most visitors will be: one gesture, and the crest fills the screen.
3. It scales with no extra design. A chapter is a road however long it is, and a new chapter or the Hall of Samurai is one more road.
4. The moment the brief asks for, turn to a work and it draws itself, is the whole experience here: the lantern lights, then the crest is drawn in it.

If John wants a true corridor with works on the walls, concept 1 is the one, and it is ready to the same level. Concept 2's poster would make a fine "about" page or print in any case.

## Limits of these prototypes

- Checked in Chromium (desktop 1440 × 900 and phone 390 × 844, with touch and with reduced motion). The WebKit build used for automated screenshots does not render CSS 3D perspective at all, so **Safari and a real iPhone have not been checked**. That is the first thing to do with the chosen concept.
- Fonts are the system's (Hiragino on a Mac or iPhone, Yu or Noto elsewhere). No font is downloaded, so the look varies a little by device.
- Five crests in the package are still being redrawn and have no steps; they show finished.
- There is no sound.

## Files

```
concepts/
  1/ 2/ 3/        index.html, style.css, main.js (the concept), core.js, core.css, catalogue.json (the same in each)
  shots/          screenshots, desktop and phone
  README.md
```

## Every Japanese string written for these prototypes

For the reviewer. Crest names, family names, chapter names, readings and step captions come from the package and are not listed.

### In all three (core.js)

| Japanese | English |
| --- | --- |
| お気に入りに追加 | Add to favourites |
| お気に入りから外す | Remove from favourites |
| お気に入り | Favourites |
| 描き方の設定 | How crests draw (settings title) |
| 速さ | Speed |
| ゆっくり / ふつう / 速い | Slow / Normal / Fast |
| 下書きの線 | Guide lines |
| 見せる / かくす | Show / Hide |
| ペンで線をなぞる | Pen follows the lines |
| オフ / オン | Off / On |
| 手順の説明 | Step notes |
| なし / 英語 / 日本語 / 両方 | Off / English / Japanese / Both |
| 描きはじめ | Start drawing |
| 正面に来たら | When I face it |
| クリックしたら | When I click |
| くり返し | Repeat |
| 墨の色 | Ink (colour) |
| 紙の色 | Paper (colour) |
| 設定 | Settings |
| ログイン | Sign in |
| ログインは準備中です。 | Sign-in is coming soon. |
| いまは、お気に入りはこのブラウザだけに保存されます。 | For now, your favourites are kept in this browser only. |
| 閉じる | Close |
| 名前・よみ・ローマ字 | (Search:) name, reading, romaji |
| 紋をさがす | Search crests |
| 章 | Chapters |
| ○件 | ○ crests found |
| ○種 | ○ crests (a count of kinds) |
| このブラウザに保存しています。ログインができるようになると、どこでも見られます。 | Kept in this browser. Sign in, when it arrives, will keep them everywhere. |
| まだありません。歩きながら、気に入った紋に印をつけてください。 | Nothing saved yet. Mark a crest you like while you walk. |
| 侍の間 | Hall of Samurai |
| 準備中：有名な武家の家紋を集めた広間です。 | Coming later: a hall for the crests of famous samurai families. |
| もう一度 | Draw again |
| 次の紋 / 前の紋 | Next crest / Previous crest |
| 入口 | Entrance |
| 百紋は一見に如かず | (the tagline) |
| 紋 | "crest", the one character in the seals |

### Concept 1

| Japanese | English |
| --- | --- |
| 金の廊下 | The Golden Corridor |
| 金の廊下を歩いて、家紋が描かれるようすを見る。 | Walk the golden corridor and watch family crests being drawn. |
| 廊下 | Corridor |
| 間取り | Floor plan |
| ○の間 (桐の間) | The ○ room (the Paulownia room) |
| 次の間 / 前の間 | Next room / Previous room |
| ○：○の間、○種 | ○ (chapter): ○ rooms, ○ crests |
| 歩く | Walk |
| 左を向く / 右を向く | Turn left / Turn right |
| 前へ進む / 下がる | Walk forward / Step back |
| 廊下へ入る | Enter the corridor |
| 914種の家紋・147の間・7つの棟 | 914 crests · 147 rooms · 7 wings |
| 好 | "like", the character in the favourite seal |
| 墨 / 朱 / 藍 / 松葉色 | Sumi black / Vermilion / Indigo / Pine green |
| 和紙 / 白 / 茶色 / うすい金 | Washi / White / Tea / Pale gold |

### Concept 2

| Japanese | English |
| --- | --- |
| 白い展示室 | The White Room |
| 白い展示室で、家紋が描かれるようすを見る。 | In a white gallery, watch family crests being drawn. |
| 展示室 | Gallery |
| 館内案内 | Directory |
| 次の展示室 / 前の展示室 | Next gallery / Previous gallery |
| ○：○室、○種 | ○ (chapter): ○ galleries, ○ crests |
| ドラッグで見まわす。紋をタップで近づく。 | Drag to look around. Tap a crest to step closer. |
| 近づく・下がる | Step closer or back |
| 家紋の展示室 | The crest gallery |
| コンパスと定規で、紋が目の前で描かれます。 | Each crest is drawn before your eyes with compass and ruler. |
| 家紋 / 展示室 / 棟 | crests / galleries / wings (under the three figures) |
| 入館する | Enter the gallery |
| 黒 / 赤 / 青 / 灰色 | Black / Red / Cobalt blue / Grey |
| 白 / クリーム色 / うすい灰色 / うすい桃色 | White / Cream / Pale grey / Pale pink |

### Concept 3

| Japanese | English |
| --- | --- |
| 灯の道 | The Lantern Road |
| 夜の道を歩くと、あんどんに家紋が描かれます。 | Walk the night road, and family crests are drawn on the lanterns. |
| 夜の道を歩くと、あんどんに紋が描かれます。 | Walk the night road. Each lantern lights, and draws a crest. |
| 夜の道 | Night road |
| 道案内 | Road map |
| ○：○の鳥居、○種 | ○ (chapter): ○ gates, ○ crests |
| 先へ進む / 前へもどる | Walk on / Back along the road |
| 散歩：自動で歩く | Stroll: walk on by itself |
| この道の鳥居 | Gates on this road |
| この鳥居の先に、あんどんが○つ | ○ lanterns beyond this gate |
| ここから次の道です。先へ進んでください。 | The next road begins here. Walk on. |
| 歩きはじめる | Begin the walk |
| 914種の家紋・147の鳥居・7つの道 | 914 crests · 147 gates · 7 roads |
| 墨 / ベロ藍 / 朱 / 苔色 | Sumi black / Prussian blue / Vermilion / Moss green |
| 灯の色 / クリーム色 / 白 / 桜色 | Lamplight / Cream / White / Cherry pink |
