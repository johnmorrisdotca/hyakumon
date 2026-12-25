# The White Room 白い展示室: second round

This is the chosen concept. This file covers what was added to it. The first round, and the other two concepts, are in `../README.md` and `../v1/`.

```sh
python3 -m http.server 8478 --directory concepts/2   # http://localhost:8478
```

Addresses are paths: `/gallery/kiri`, `/gallery/kiri/gosan-no-kiri`, `/tower/7`, `/samurai/2`, `/golden`, `/golden/1`, `/book`, `/building`, `/directory`, `/credits`, `/works`, and `/mon/<no>/<id>` for one crest. Old `#room/crest` links are taken to their paths. Install the build dependencies with `pnpm install --frozen-lockfile`, then run `python3 scripts/release.py` and serve it with `node concepts/2/scripts/serve.mjs <port>`.

The gallery source is in `src/concepts/2/`. Run `pnpm build` from the checkout root to emit the modules at their existing URLs in `concepts/2/`, including after regenerating data. The release copies the compiled modules and assembles the static pages in `public/`.

## The building

[The museum plan](../../docs/building.md) describes the geometry, expansion stages and collection coverage. The directory's sign lists the floor of every gallery. The room controls link to the same room on `/building` and back. The walk follows the doors and corridors in the plan. Floor changes use the lifts, or the Tower stairs between its floors.

## Works in a sandboxed frame

- Nothing is fetched. The catalogue is a module (`catalogue.ts`), not a JSON request.
- No `<img>` has a remote source. Every crest, large or small, is inline SVG from the package's own modules on jsDelivr, imported when it comes into view. A small mark is an empty ring until its module arrives, and stays one if it never does.
- Full screen, downloads, `localStorage` and the address bar are each tried and may be refused; the page carries on.

## Keys

| Key | Does |
| --- | --- |
| ← → | The next stop: a work, then its wall label (centred and close enough to read), then the next work. Past the last label you face the doorway, and once more goes through it into the next gallery. The same going back. |
| L | The wall label of the work you face, and again back to the work |
| [ ] or Page Up, Page Down | The previous or next room. In the tower, Page Up climbs and Page Down goes down. |
| ↑ | Look up: the whole room as tiles |
| ↓ or Esc | Back down, or step back from a work |
| Enter, Space | Step up to the work you face, or back; through a doorway you face |
| R | Draw again |
| G, F, P | The whole room; this crest full screen; this crest as a poster |

A pressed button gives the focus back at once, and any touch gives the frame the focus, so keys keep working after a click.

## The notes, one by one

1. **Keyboard through the doors.** As in the table above.
2. **Looking up is the room's visual index.** Drag the view down, press ↑, or push the wheel away: the camera tilts to the ceiling and the room opens as tiles. Every work is a tile with its number and name, in the room's order, under the room's name; the one you came from is outlined in red and marked. A click on a tile brings you back down, face-on to that work. The small grid button at the right edge does the same. There is no separate ceiling surprise.
3. **Drawing timing.** The rub-out of the guide lines is not changed from the site: the package is getting an option for it. `GUIDE_FADE_SECONDS = 1.4` is in `core.ts`, and is passed to `animatedSvg` in `Player.play` once that option exists. What the site does do: a finished crest fades out over 0.9 s before it is drawn again, instead of vanishing, and a repeating drawing rests 4.2 s between rounds.
4. **A click mid-draw finishes the crest.** It never starts it over. Only ↻ (or R) replays. The "start drawing" setting now reads "When I face it" or "When I press ↻".
5. **The name zooms in; full screen.** Clicking the work's name in the strip steps up face-on. The small corner button at the top right (or F) shows the crest as large as the screen and draws it there. It asks the browser for real full screen and, when that is refused, the page-filling view is already showing.
6. **Directory rows.** A row is one target: a click, a double click or Enter anywhere on it goes there.
7. **No broken images.** See "Works in a sandboxed frame".
8. **Directory as a museum sign.** Two views, with the sign first. The **sign** is the board at a museum entrance: each wing with its big number, its name and its range of gallery numbers, and every gallery as a numbered line; a red dot legend and a black bar mark where you are. Below the seven wings are the Tower, the Hall of Samurai and your crest book. The **list** is the earlier register, one wing at a time, with a crest mark on each row. I kept both because they answer different questions: the sign shows the whole building on one board, the list shows what each family looks like. Search works in either and gives crest rows.
9. **Likes.** A quiet heart on each work. Your own like is kept in this browser and shown as a filled heart. No number is shown, because there is none. `likes` in `core.ts` is the whole hook: `readRoom(ids)` is the one read when a gallery is entered and fills `likes.counts`; `write(id, liked)` is the one write on a click. The heart shows a count as soon as `counts` has one. Nothing polls.
10. **Room overview.** Note 2.

## The crest book 紋帳

Favourites are a place, separate from likes: a ribbon on each work keeps it in your book. The book is a bound book lying open. The left page has the title, the count and the seven chapters; the right page has the chosen chapter, its kept crests grouped by family, each with the crest, its name in Japanese with the reading, and in English. A click on an entry goes to that work on its wall; the small poster button shows its poster.

- An empty book says so and asks you to press a ribbon. An empty chapter says "nothing yet".
- Keeping a crest shows a short line ("Kept in your crest book") and the "My book" button turns red for a moment, with the new count.
- It opens from the top bar and from the directory sign.
- **Why a book and not a room:** a room holds eight works and a book has no end; a book has chapters, which is how the gallery is to be arranged; you can open it from anywhere without walking; and 紋帳, the crest book, is the object crests have always been kept in.
- **Storage:** `localStorage` key `hyakumon.book`, one array, oldest first, of `{ id, at }` (crest id, ISO time). **Sync plugs in at `book` in `core.ts`** and nowhere else: after sign-in, merge the server's list by id, and send each `toggle` as one write.

## A crest's own poster

Any crest can be shown as the entrance poster: its name in the huge type, its reading and English, the red sun with the crest drawing itself, the top rule with its family and number, and three figures (number, family, wing).

- In: the poster button in the strip (or P), and the poster button on a book entry.
- Out: "Back to the gallery" or "Back to your book" returns to exactly where you were. "See it on the wall" goes to the work.
- The live poster fits the full crest name and its catalogue reading on one line when the name has furigana. The poster images keep their separate kana captions.

## Drilling down from the entrance

The sun, the crest name shown after the drawing, and the wall link lead to the crest on display. The sun grows to fill the screen and you are standing face-on to that crest in its gallery. Step captions accompany the drawing on the crest's own page. The red 百紋 disc at the top left leads back to the entrance, where the sun carries on from the crest you were looking at.

## Take a photo 写真を撮る

From a work (the camera in the strip) and from a poster. Everything is drawn on a canvas on the visitor's device from the package's SVG.

| Choice | File |
| --- | --- |
| Framed, as it hangs (from a poster: the poster) | `<id>-framed.png` or `<id>-poster.png`, with `hyakumon.com` in red |
| The crest alone | `<id>.png`, 2048 px, clear background |
| The drawing file | `<id>.svg`, the package's own |
| Wallpaper | `<id>-<size>.png` |

- **Wallpaper sizes:** this screen (`screen.width × screen.height × devicePixelRatio`), iPhone 1290 × 2796 and 1179 × 2556, Android 1440 × 3120 and 1080 × 2400, desktop 2560 × 1440, 3840 × 2160 and 5120 × 2880.
- **Styles:** poster (sun, crest, name), crest on paper, dark. Paper and ink are the ones chosen in Settings.
- **Composition:** on a phone the crest sits below the middle, clear of the clock and of the home bar, with the name between the two; on a desktop it is clear of the menu bar and the Dock.
- One canvas per request, released at once afterwards; a "preparing" line shows while a large one is made. The preview is the same drawing at a small size.
- In a frame that blocks downloads, the dialog says so before and after, and names hyakumon.com.

## The plate number and the complexity line

- **The number.** The entrance poster and every crest's poster set the crest's catalogue number as a large numeral (`№ 087`), with its id and its gallery code small beside it. It is the crest's `no` in the package manifest. It changes with the crest, and riffles with the shuffle. The manifest's numbers run from 1 to 915 with one number unused, so the range in the top rule is worked out from the data and reads `№ 001 — 915`.
- **Complexity.** One small line under the number: the package's `stats.score` as an integer with thousands separators, the rank among all crests (most complex is 1st; equal scores share a rank), and a thin bar that is the package's own `meter` (0 to 100). No top score is written anywhere; a five-digit score fits. It is also in the poster view and in the crest book's entries. **On a wall label it is quieter:** at rest only the thin meter and a tiny score, under the name; stepping up close to the work, or clicking the label (which brings it to the middle of the screen), opens one line that never wraps (`Complexity 複雑さ 46 · 741 / 914`). In the tower that line is always open. The Hall of Samurai's labels do not carry it, to leave room for the house and its notes.
- Score, meter and number are in `catalogue.ts` (values five to seven of each crest); the rank is worked out in `loadCatalogue`.

## Credits and Other works

Two pages set as museum wall text, opened from the entrance poster's top rule, from the directory sign (the "About" wing at the foot), and at `#credits` and `#works`.

- **Credits クレジット.** Concept and site by John Morris; the package, its licence and its three links; the source book, with the title, editor, publisher, year, NDL permalink, call number and rights line copied from the package's `NOTICE.md`; and a line that the fonts are the device's own.
- **Other works ほかの作品.** The collection index groups public repositories by subject and counts the entries in the catalogue. Exhibits show their names, descriptions and relevant links.
  - `scripts/make-works.mjs` writes `works.ts` from the repository list and the npm registry search response. The page imports the catalogue as a module.
  - The release checks the published npm scope and the Demo links. The catalogue marks apps outside npm with `nonNpm`.
  - `itsutsu.com` and `sumilabu.com` are added as live sites. **I could not check that sumilabu.com is public**; its repository is.
  - Seven repositories have no description (fuda-cards, meigen-sports, koyomi-calendars, hoshi-stars, hako-devices, kinshu, itsutsu) and show none. `kinshu` and `sumilabu` are given no Japanese word because I was not sure of one.

## The narrow-window fix

At 720 px and under, the poster is a column that now scrolls instead of shrinking its children, and the sun has no negative margin. The entrance, the crest poster, the book, the tower, the Golden Room, the room index, the photo dialog and the two pages were checked at 600 × 1000, 390 × 844 and 720 × 600: no squashed sun, no sideways overflow.

## Focus mode 集中モード

One crest drawing itself, and nothing else on the page. When it is finished it rests about three seconds, the ring opens, and the next one draws.

- **In:** the "Focus" link in the entrance poster's top rule, the ring button in the gallery's corner controls, the ◎ button in a crest's poster and in the full-screen view, or the `.` or `Z` key anywhere.
- **What shows:** on the entrance and on a poster, the red sun; from a wall, the work's own paper in the ink chosen in Settings. At the foot, very small: 百紋 hyakumon, and the crest's number and name.
- **Order:** from the entrance or a poster, the whole catalogue in the books' order from the crest on show. From a wall, the rest of that room, then the rooms after it.
- **Moving:** ← → (or a swipe) for the next or previous crest. A hint says so for five seconds. The pointer hides after three idle seconds.
- **Out:** Esc, `.`, `Z`, or the faint × at the top right. It is a layer over the page, so what was underneath is exactly as it was left.
- **Reduced motion:** each crest shows finished and rests six and a half seconds.
- It does not ask the browser for full screen.

## The moment before a drawing

Every drawing now begins with about 0.7 s of anticipation: one faint ring opens from the centre of the sheet while whatever is on the paper fades. It applies to arriving face-on, ↻, the full-screen and poster views, and the sun after the shuffle lands, because it lives in `Player.play` (`ANTICIPATION` in `core.ts`). A click during it starts the drawing at once; it cannot stack, because each `play` ends the one before. Under reduced motion there is no ring and no wait. It uses only transform and opacity.

## The shuffle in the sun

About once a minute, while the entrance is showing, the tab is visible and nobody has touched anything for nine seconds, the sun riffles through crests: it starts slowly, runs up to a blur of about twenty a second, slows, lands on one, and draws it as usual. Never under reduced motion.

- The frames are finished SVG strings from the package's crest modules, loaded once: every fourth family's plain form, 37 crests across all seven chapters. No animation runs during the riffle.
- Each cut is clean. The sun gives a small tick with every frame, and at speed the crest is slightly blurred and lifted.
- A click on the sun during the riffle stops it on the crest showing. A click on the landed crest still goes to its wall.
- The Golden Room has no entrance screen of its own, so the shuffle is in the sun only.

## The Golden Room 黄金の間

The Golden Corridor's look lives on as a period room inside the museum. After the Hall of Samurai there is one white gallery with a small gold-and-lacquer building standing against its far wall: an eave, a name board, two gold sliding doors between two round windows, a wooden deck. Walk up, and the doors slide apart.

- **Inside:** three gold rooms in the Golden Corridor's manner (gold-leaf walls with black lacquer posts and beams, a coffered ceiling, a board floor), with crests hung as scrolls on green brocade. In the middle of each room's far wall is the **round window, 丸窓, with a crest drawing itself**.
- **What hangs there:** the 24 motifs with the most versions in the crest books, each in its plain form, the most-drawn first (chrysanthemum, flower lozenge, lozenge, clove, knot-eye, paulownia and so on). The most-drawn of each eight is in the round window. The tower holds the hardest crests and the hall the famous houses; the pavilion holds the classics. The list is worked out in `main.ts` from the catalogue, not typed.
- **Coming out:** the doorway at each end of the three rooms is signed "Way out, to the white gallery", and leads back to the white gallery, facing the pavilion.
- **Getting there:** the directory sign has it as its own wing (from outside, and each room inside); it is the gallery after the Hall of Samurai, so the doors and the keys reach it; `#pavilion` and `#pavilion/1` are its addresses. It is not linked from the entrance poster.
- **Ported from concept 1:** the gold-leaf and speck textures, the wall, floor and ceiling, the scroll mounting, the sliding doors and the round window. It is all in this app's `style.css`; concept 1's files are not loaded.
- A room is built only when you enter it, like every other room.

## The Tower of Complexity 複雑な紋の塔

Ten floors of ten works, after the last family gallery. Each floor is harder than the one below.

- **The rule**, in `scripts/make-halls.mjs`: the most complex crest (`stats.score`) of each motif family, the 100 highest of those, lowest on floor 1. The list is written to `halls.ts` by the script from the published manifest 0.37.0 and is not typed by hand.
- **Look-alikes:** I looked at all 100 together. With one crest per family, no two are near-identical, so **no swaps were made**.
- **Climbing:** the doorways are stairs. Going through, the view rises (or sinks) as the light closes, and you arrive from below (or above). The floor number is painted large on the floor, and is on the sign over the stairs.
- **Labels:** floor and number, name, the complexity line (score, rank, meter), and the counts of arcs, circles, lines and compass widths.
- Page Up and Page Down climb and go down.

| Floor | Crests (score) |
| --- | --- |
| 10 | 中輪五つ松 chuwa-itsutsu-matsu (1937), 抱き南天 daki-nanten (2317), 八つ藤 yatsu-fuji (2640), 丸に揚羽蝶 maru-ni-agehacho (2663), 変わり亀の丸 kawari-kame-no-maru (2740), 鶴の丸 tsuru-no-maru (2974), 米津笹 yonezu-zasa (3022), 葉敷き菊 hashiki-giku (3181), 葵車 aoi-guruma (3439), 束ね桜 tabane-zakura (4081) |
| 9 | 織部桐 oribe-kiri (1458), 丸に三本杉 maru-ni-sanbon-sugi (1542), 蘭の丸 ran-no-maru (1612), 中輪に立ち袋 chuwa-ni-tachi-fukuro (1674), 笹竜胆 sasa-rindo (1725), 違い稲 chigai-ine (1773), 兜貝 kabuto-gai (1837), 桔梗の散る枝 kikyo-no-chiru-eda (1842), 花山吹 hana-yamabuki (1867), 丸に橘 maru-ni-tachibana (1889) |
| 8 | 丸に一つ鍵 maru-ni-hitotsu-kagi (1086), 筥扇 hako-ogi (1087), 五つ蓮華 itsutsu-renge (1120), 丸に抱き波 maru-ni-daki-nami (1194), 永楽銭 eiraku-sen (1270), 河骨菱 kohone-bishi (1275), 五つ茶の実 itsutsu-cha-no-mi (1352), 大割り牡丹 owari-botan (1398), 雨雲 ama-gumo (1416), 細輪に三つ梶 hosowa-ni-mitsu-kaji (1455) |
| 7 | 三つ割り木瓜 mitsuwari-mokko (841), 寄生木 hoya (850), 丸に石竹 maru-ni-sekichiku (852), 桑名団扇 kuwana-uchiwa (872), 三つ綱錨 mitsu-tsuna-ikari (891), 三つ結綿 mitsu-yuiwata (914), 板倉巴 itakura-tomoe (941), 中陰花菱崩し chu-kage-hanabishi-kuzushi (958), 撫子 nadeshiko (1019), 丸に唐花浮線綾 maru-ni-karahana-fusen-ryo (1079) |
| 6 | 祇園守 gion-mamori (696), 三つ蔓真桑 mitsu-tsuru-makuwa (707), 唐草輪 karakusa-wa (710), 丸に蔦 maru-ni-tsuta (710), 三つ胡桃 mitsu-kurumi (712), 三つ剣柊 mitsu-ken-hiiragi (714), 向かい杜若菱 mukai-kakitsubata-bishi (749), 丸に抱き茗荷 maru-ni-daki-myoga (751), 丁子菱 choji-bishi (790), 花笠米沢 hanagasa-yonezawa (808) |
| 5 | 三つ花輪違い mitsu-hana-wachigai (537), 浮線井筒 fusen-izutsu (561), 抱き菫 daki-sumire (579), 細抱き角 hoso-daki-tsuno (612), 三つ葉柏 mitsuba-gashiwa (615), 楓枝丸 kaede-eda-maru (639), 三つ寄せ裏梅 mitsu-yose-ura-ume (651), 一つ鎌 hitotsu-kama (659), 四つ環ふくら雀 yotsu-kan-fukura-suzume (691), 半鐘 hansho (693) |
| 4 | 三つ割りクルス mitsuwari-kurusu (437), 三つ唐辛子 mitsu-togarashi (453), 春風の雪輪 harukaze-no-yukiwa (457), 粟の丸 awa-no-maru (492), 五つ銀杏 itsutsu-icho (496), 八つ鷹の羽 yatsu-takanoha (504), 三つ瓶子 mitsu-heishi (512), 六つ結び釜敷 mutsu-musubi-kamashiki (512), 抱き合わせ沢瀉 dakiawase-omodaka (516), 花車 hana-guruma (518) |
| 3 | 三つ陣頭巾 mitsu-jin-zukin (329), 三つ豆蔵 mitsu-mamezo (369), 剣輪宝 ken-rinpo (387), 八重鉄線 yae-tessen (390), 三つ割り蕨 mitsuwari-warabi (406), 五つ鉞 itsutsu-masakari (407), 紐付き鼓 himotsuki-tsuzumi (417), 三つ提灯 mitsu-chochin (417), 三つ割り組合せ亀甲 mitsuwari-kumiawase-kikko (419), 真向き兎 usagi (428) |
| 2 | 五つ環 itsutsu-kan (307), 五つ玉 itsutsu-tama (307), 額に二八 gaku-ni-nihachi (307), 才槌菱 saizuchi-bishi (308), 丸に三つ梔子 maru-ni-mitsu-kuchinashi (311), 槌車 tsuchi-guruma (313), 五つ雁金 itsutsu-karigane (317), 琴柱に爪 kotoji-ni-tsume (319), 五つ唐鐶に井桁 itsutsu-karakan-ni-igeta (323), 八つ矢車 yatsu-yaguruma (323) |
| 1 | 三つ割り羽根 mitsuwari-hane (233), 糸輪に帆菱 itowa-ni-hobishi (236), 細輪に麻の葉 hosowa-ni-asa-no-ha (270), 六つ糸巻 mutsu-itomaki (279), 五つ瓢箪 itsutsu-hyotan (282), 丸に梨の切り口 maru-ni-nashi-no-kiriguchi (287), 三つ枡大割蔦 mitsu-masu-owari-tsuta (292), 束ね熨斗 tabane-noshi (293), 三つ独楽 mitsu-goma (296), 細輪に星付き三つ鍬形 hosowa-ni-hoshitsuki-mitsu-kuwagata (303) |

## The Hall of Samurai 侍の間

After the tower: seven rooms, a little more formal (a dark rail on the walls, a red runner on the floor). Each work is labelled with its house first, in Japanese with the reading and in English, then the crest's own name. A house's crests hang side by side and are never split between rooms.

- **Data:** the manifest's `families` on a crest. `scripts/make-halls.mjs` keeps warrior houses only and joins entries with the same kanji (Ashikaga and "Ashikaga (granted)"; Hojo and "Hojo (Kamakura)"). A crest leaves a house only when its record no longer names that house, by `id` or by name.
- **Included, 38 houses:** Tokugawa 徳川 (とくがわ): 三つ葉葵、丸に三つ葉葵; Matsudaira 松平 (まつだいら): 三つ葉葵、丸に三つ葉葵; Honda 本多 (ほんだ): 立ち葵、丸に立ち葵; Maeda 前田 (まえだ): 丸に梅鉢、加賀梅鉢; Mizuno 水野 (みずの): 立ち沢瀉、丸に立ち沢瀉; Fukushima 福島 (ふくしま): 立ち沢瀉; Yamauchi (Tosa) 山内 (やまうち): 三つ柏、丸に三つ柏; Toki 土岐 (とき): 桔梗、丸に桔梗、土岐桔梗; Akechi 明智 (あけち): 桔梗; Toyotomi 豊臣 (とよとみ): 五三桐、五七桐; Ashikaga 足利 (あしかが): 五三桐、二つ引両、丸に二つ引両; Oda 織田 (おだ): 織田木瓜; Hotta 堀田 (ほった): 堀田木瓜; Minamoto (Genji) 源氏 (げんじ): 笹竜胆; Asano 浅野 (あさの): 違い鷹の羽、丸に違い鷹の羽; Taira (Heike) 平家 (へいけ): 揚羽蝶; Ikeda 池田 (いけだ): 揚羽蝶、丸に揚羽蝶; Hosokawa 細川 (ほそかわ): 九曜; Chiba 千葉 (ちば): 九曜; Yamanaka 山中氏 (やまなかし): 三日月; Mori (Choshu) 毛利 (もうり): 一文字に三つ星; Satake 佐竹 (さたけ): 日の丸扇; Tachibana 立花 (たちばな): 祇園守; Sanada 真田 (さなだ): 六文銭; Tsutsui 筒井 (つつい): 井桁; Hojo 北条 (ほうじょう): 三つ鱗; Hojo (Odawara) 後北条 (ごほうじょう): 丸に三つ鱗; Kato 加藤 (かとう): 蛇の目; Shimazu 島津 (しまづ): 丸に十字、丸に十文字; Itakura 板倉 (いたくら): 板倉巴、輪違い; Takeda 武田 (たけだ): 花菱、武田菱; Azai 浅井 (あざい): 三つ盛り亀甲に花菱; Niwa 丹羽 (にわ): 丹羽違い棒; Hachisuka 蜂須賀 (はちすか): 丸に左万字; Sasaki 佐々木 (ささき): 四つ目結; Kyogoku 京極 (きょうごく): 四つ目結; Wada 和田 (わだ): 丸に隅立て四つ目; Hatakeyama 畠山 (はたけやま): 輪違い.
- **Left out:** Sugawara (Tenjin shrines) 菅原; The Imperial House of Japan 皇室; The Government of Japan 日本政府; Tachibana 橘; Fujiwara 藤原; Ichijo 一条; Uda Genji 宇多源氏; Sumitomo 住友; Hachiman shrines 八幡社. These are shrines, the Imperial House, the government, court families and a merchant house. Uda Genji is left out because its best-known members, 佐々木 (Sasaki) and 京極 (Kyogoku), are already in the hall. 源氏 and 平家 stay. Yamanaka Shikanosuke is one man, not a house: he hangs under 山中氏 (the Yamanaka house), and the label names 山中鹿介.
- **History:** none is written. Each label has an empty, dashed slot marked "Notes coming 解説は準備中". **Every house's history needs a cited source before it is written**, and each fact checked in both languages; the package has no source for the houses.

## Files

The module sources below are in `src/concepts/2/`. The scripts are in `concepts/2/scripts/`.

| File | Holds |
| --- | --- |
| `main.ts` | The rooms, the camera moves, the keys, the overview, full screen, the book, the entrance |
| `core.ts` | The package, the player, likes, the book's store, the directory, the camera |
| `poster.ts` | The poster view, the photographs and the wallpapers |
| `halls.ts`, `scripts/make-halls.mjs` | The tower's 100 and the houses, and the script that writes them |
| `pages.ts`, `works.ts`, `scripts/make-works.mjs` | The credits and Other works pages, the list of works, and the script that writes it |
| `catalogue.ts` | Chapters, families and, for each crest, its names, number, score and meter from the manifest |
| `i18n/` | `languages.ts` (the languages), `index.ts` (`t`, `localPath`, `describe`), house names (`crests.<code>.ts`); the phrase modules (`<code>.ts`) are made from `messages/<language>/<topic>.json` at the top of the repository |
| `picker.ts`, `store.ts`, `names.ts`, `plan.ts` | The language chooser; the one record of a visitor's choices; the names and kanji marks that are the same in every language; how the Samurai houses are split between rooms |
| `scripts/check-i18n.mjs` | Fails on a gap in a language or a string left in the code; run by `scripts/release.py` |
| `scripts/make-messages.mjs` | Turns `messages/` into the phrase modules; run by `pnpm build` |

## Not done, or not checked

- **Safari and a real iPhone are still not checked.** The WebKit build used for automated screenshots does not render CSS 3D at all.
- **Inside a sandboxed preview frame** nothing was tested directly; the page was built to its stated limits (no fetch, no remote images, imports from jsDelivr only).
- The overview opens by a fade with the tiles settling into place, not by each framed work flying to its tile.
- No sound. No backend, account, count or sync.
- The entrance returns with a short pause, because the poster fades back in.

## New Japanese for review

| Japanese | English |
| --- | --- |
| いいね / いいねを取り消す | Like / Liked. Take it back |
| 紋帳 / わたしの紋帳 | (My) crest book |
| 紋帳に入れる / 紋帳から外す | Keep in your crest book / Take it out |
| 紋帳に入れました / 紋帳から外しました | Kept in your crest book / Taken out of your crest book |
| 紋帳をひらく / 紋帳にもどる | Open your book / Back to your book |
| まだ白紙です | (The book is) still blank |
| 言語 | Language (the chooser's title) |
| デスクトップ | Desktop (a wallpaper size) |
| 系統 | family (the label under a crest's family on its poster) |
| 気に入った紋のリボンを押すと、ここに書きこまれます。 | Press the ribbon on a crest you want to keep, and it is written in here. |
| この章には、まだありません。 | Nothing kept in this chapter yet. |
| ○種 / ○点 | ○ crests kept / ○ works |
| このブラウザに保存しています。 | Kept in this browser. |
| いまのところ、紋帳といいねはこのブラウザの中だけに保存されます。 | For now, your crest book and your likes are kept in this browser only. |
| ↻を押したら | When I press ↻ |
| 案内板 / 一覧 / 表示 | Sign / List / View |
| 棟 | Wings |
| 現在地 | You are here |
| 行きたい展示室をえらんでください。 | Choose a gallery. |
| 第○棟 ○：展示室 ○–○、○種 | Wing ○, ○: galleries ○–○, ○ crests |
| この部屋の紋をぜんぶ見る / この部屋の紋 / 部屋にもどる | See every crest in this room / The crests in this room / Back to the room |
| さっきの紋 | The crest you were at |
| この紋を全画面で見る / 全画面 | This crest, full screen / Full screen |
| 前へ / 次へ | Previous / Next |
| もう一度描く | Draw again |
| この紋の正面へ | Face this crest |
| ドラッグで見まわせます。見上げると部屋ぜんぶが見えます。← → で進み、ドアの先へも行けます。[ ] で部屋を移れます。 | Drag to look around. Look up to see the whole room. ← → walk on, through the doors too. [ ] change room. |
| 次の部屋 / 前の部屋 | Next room / Previous room |
| 複雑な紋の塔 / ○階 | Tower of Complexity / floor ○ |
| 上の階ほど、描くのがむずかしい紋です。 | Each floor is harder to draw than the one below. |
| 上の階へ / 下の階へ | Stairs up / Stairs down |
| 点数 / 目盛り / 弧 / 円 / 直線 / コンパスの幅 | score / meter / arcs / circles / lines / compass widths (the package's own terms) |
| 侍の間 | Hall of Samurai |
| 武家の家紋 | Crests of warrior houses |
| 解説は準備中 | Notes coming |
| 入口へもどる | Back to the entrance |
| 展示室で見る / この紋を展示室で見る | See it on the wall / See this crest on the wall |
| 展示室にもどる | Back to the gallery |
| この紋のポスター / ポスター | This crest as a poster / Poster |
| 番号 | number |
| 写真を撮る | Take a photo |
| 画像 / 壁紙 / スタイル / 大きさ | Pictures / Wallpaper / Style / Size |
| 額入り（展示のまま） | Framed, as it hangs |
| 紋だけ / 背景なし | The crest alone / clear background |
| SVGファイル | The drawing file |
| 紙地 / 黒地 | Crest on paper / Dark |
| この画面に合わせる | Fit this screen |
| 壁紙を保存 | Save wallpaper |
| 画像を作っています… / 壁紙を用意しています… | Making the picture… / Preparing your wallpaper… |
| ○ を保存しました。 | Saved as ○. |
| 保存されないときは、このプレビューの制限が原因です。hyakumon.com でお試しください。 | If nothing was saved, this preview blocks downloads. It works on hyakumon.com. |
| このプレビューでは保存できないことがあります。hyakumon.com では保存できます。 | Saving may be blocked in this preview. It works on hyakumon.com. |
| すみません、ここでは画像を作れませんでした。hyakumon.com でお試しください。 | Sorry, the picture could not be made here. Please try on hyakumon.com. |
| 黄金の間 / 第一室・第二室・第三室 | The Golden Room / room 1, 2, 3 |
| 白い展示室の中に建てた黄金の間です。どうぞ中へ。 | A golden room built inside the white gallery. Step in. |
| いちばん親しまれてきた紋を、もとの形で | The best-loved motifs, each in its plain form |
| 中へどうぞ。 | (A period room.) Step inside. |
| 出口：白い展示室へ | Way out, to the white gallery |
| 白い展示室の中の黄金の間 | a golden room inside the white gallery |
| 外から見る / 中 第一室 | From outside / Inside, room 1 |

Applied from the Japanese review: 補助線 (was 下書きの線), 隠す (was かくす), 名前・読み・ローマ字, the polite hint, the new page description, もう一度描く, and 棟 for wings throughout (章 is used only for the chapters of the crest book).

Applied from the second review: 複雑な紋の塔, 黄金の間 (The Golden Room) with 第一室 to 第三室, 白い展示室 throughout, 額入り（展示のまま）, 紙地, さっきの紋, この部屋の紋, ペンが線をたどる, 描きはじめるとき, the two reworded sentences, and 山中氏.

### New since that review, for the next one

| Japanese | English |
| --- | --- |
| 複雑さ 1,904 | Complexity 1,904 |
| 第37位 / 914 | 37th of 914 |
| 山中氏（やまなかし）／ 山中鹿介 | the Yamanaka house / Yamanaka Shikanosuke (the reading やまなかし is mine) |
| この館について | About (the wing at the foot of the sign) |
| クレジット | Credits |
| ほかの作品 | Other works |
| このサイト / 企画・制作：John Morris | The site / Concept and site by John Morris |
| 家紋 / もとになった本 / 書体 | The crests / The source book / Type |
| ここにある家紋は、すべてオープンソースのパッケージ …（MITライセンス）のものです。コンパスと定規で、割付から描いています。 | Every crest here comes from the open-source package … (MIT licence), where each is drawn from its construction with compass and ruler. |
| パッケージのデモ | Package demo |
| 書名 / 編者 / 出版者 / 所蔵 / 請求記号 / 権利 | Title / Edited by / Published by / Held at / call number / Rights |
| 国立国会図書館デジタルコレクション | National Diet Library Digital Collections |
| 国立国会図書館で「保護期間満了」と表示されています。 | Marked 保護期間満了 … (the English keeps the public-domain sentence from the notice) |
| 薫志堂、東京、1892年（明治25年） / 風祥堂、東京、1891年（明治24年） | Kunshidō, Tokyo, 1892 / Fūshōdō, Tokyo, 1891 |
| どちらの本の画像も、パッケージにはいっさい入っていません。入っているのは、そこから描き起こした線だけです。紋の意匠はだれのものでもなく、図はこのパッケージが描いたものです。 | No scan, crop or picture of either book is in the package: only the paths drawn from them. The designs belong to no one; the drawings are the package's own. |
| フォントは、お使いの端末に入っているものを使っています。ダウンロードはしません。 | The fonts are the ones already on your device. None is downloaded. |
| オープンソース作品 ○ 点 | ○ open-source projects |
| サイト / デモ | Site / Demo |
| 日本とことば / 宇宙 / 地図と国 / スポーツ / ゲームとパズル / ツールと部品 | the six group names |

The Japanese word given for each repository name, with the meaning shown: 家紋 family crests, 辞書 dictionary, 部首 kanji radicals, 言葉 words, 組み文字 letters put together, 引き出し a drawer, 暦 calendar, 地球 the Earth, 惑星 planets, 星 stars, 宇宙船 spaceship, 地図 map, 国 country, 旗 flag, 競技場 stadium, 選手 athlete, 道具 gear, 名言 famous words, 対戦 a match, 五つ five, 並べ line them up, トランプ playing cards, 札 cards, 一つ one, ドミノ dominoes, ジャラジャラ the clatter of tiles, 双六 backgammon, 軍人 soldier, 天下 the whole realm, コロコロ rolling, 数 numbers, 迷宮 maze, 水道 water pipes, 繋ぎ joining, 飛び石 stepping stones, 地雷 land mine, キューブ cube, 宝石 gems, からくり contraptions, 家族 family, 種 seed, 箱 box. These are my readings of the names, not taken from the repositories.
| 集中モード | Focus mode |
| ← → で次の紋 · Esc で終わる | ← → next · Esc to leave |
| 集中モードを終わる | Leave focus mode |

## A link for every crest

- A crest poster and focus mode use `/mon/<no>/<id>`, where `no` is the package's permanent crest number. The address is replaced in place. Closing the view restores the underlying page.
- Opening `/mon/885/ura-yamabuki`, `/mon/885` or `/mon/ura-yamabuki` shows the same crest poster and gives it the full address in the browser. The share button uses the full address.
- `python3 scripts/release.py` writes one `public/mon/<no>/<id>.html` per crest with a visible heading with furigana and its own title, description, canonical address and preview tags. It also writes `public/sitemap.xml`. `node scripts/make-og-images.mjs --port 8480` writes `public/og/<id>.png` from the poster at `/?card=<id>`. Use an available port from 8480 to 8499. Use `--force` to redraw existing pictures or `--only id,id` for selected crests.

## Share a search

The directory's search opens directly at `/search?q=yamabuki`. Typing updates the address. Submitting with Enter or the search button adds a history entry, so Back restores the previous submitted query. The release writes the static search page and includes it in the sitemap.

## Today

The directory links to `/today`, where a tear-off calendar sits beside the day's crest. Both change at local midnight. The crest links to its own poster. The release writes the static page and includes it in the sitemap.
