// Two pages set like museum wall text: the credits, and John Morris's other works as a collection index.
// The source facts in the credits are copied from the package's own NOTICE.md; nothing is added to them.
import { bi, esc, pad } from "./core.js";
import works from "./works.js";

const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

const credits = () => `<article class="wall-text">
  <header><b lang="ja">クレジット</b><span>Credits</span></header>
  <section>
    <h3>${bi("The site", "このサイト")}</h3>
    <p class="lead">${bi("Concept and site by John Morris.", "企画・制作：John Morris")}</p>
  </section>
  <section>
    <h3>${bi("The crests", "家紋")}</h3>
    <p>${bi(`Every crest here comes from the open-source package <code>@johnmorrisdotca/kamon-crests</code> (MIT licence), where each is drawn from its construction with compass and ruler.`, `ここにある家紋は、すべてオープンソースのパッケージ <code>@johnmorrisdotca/kamon-crests</code>（MITライセンス）のものです。コンパスと定規で、割付から描いています。`)}</p>
    <p class="links">${link("https://www.npmjs.com/package/@johnmorrisdotca/kamon-crests", "npm")} ${link("https://github.com/johnmorrisdotca/kamon-crests", "GitHub")} ${link("https://johnmorrisdotca.github.io/kamon-crests/", bi("Package demo", "パッケージのデモ"))}</p>
  </section>
  <section>
    <h3>${bi("The source book", "もとになった本")}</h3>
    <p class="lead" lang="ja">伊呂波分新撰紋帳</p>
    <dl>
      <div><dt>${bi("Title", "書名")}</dt><dd><span lang="ja">伊呂波分新撰紋帳</span> (<i>Iroha-wake shinsen monchō</i>)</dd></div>
      <div><dt>${bi("Edited by", "編者")}</dt><dd><span lang="ja">井上勝五郎</span> (Inoue Katsugorō)</dd></div>
      <div><dt>${bi("Published by", "出版者")}</dt><dd>${bi(`<span lang="ja">薫志堂</span> (Kunshidō), Tokyo, 1892`, "薫志堂、東京、1892年（明治25年）")}</dd></div>
      <div><dt>${bi("Held at", "所蔵")}</dt><dd>${bi("National Diet Library Digital Collections", "国立国会図書館デジタルコレクション")}, ${link("https://dl.ndl.go.jp/pid/780550", "info:ndljp/pid/780550")}, ${bi("call number", "請求記号")} <span lang="ja">特59-56</span></dd></div>
      <div><dt>${bi("Rights", "権利")}</dt><dd>${bi("Marked 保護期間満了 (protection expired; Public Domain Mark). Printed in 1892, it is in the public domain in Japan and in the United States.", "国立国会図書館で「保護期間満了」と表示されています。")}</dd></div>
    </dl>
    <p>${bi("No scan, crop or picture of the book is in the package: only the paths drawn from it. The designs belong to no one; the drawings are the package's own.", "この本の画像は、パッケージにいっさい入っていません。入っているのは、そこから描き起こした線だけです。紋の意匠はだれのものでもなく、図はこのパッケージが描いたものです。")}</p>
  </section>
  <section>
    <h3>${bi("Type", "書体")}</h3>
    <p>${bi("The fonts are the ones already on your device. None is downloaded.", "フォントは、お使いの端末に入っているものを使っています。ダウンロードはしません。")}</p>
  </section>
</article>`;

let number = 0;
const exhibit = (w) => `<li class="exhibit">
  <b>W–${pad(++number, 2)}</b>
  <h4>${esc(w.name)}</h4>
  ${w.word ? `<p class="word"><span lang="ja">${esc(w.word.ja)}</span><span>${esc(w.word.en)}</span></p>` : ""}
  ${w.description ? `<p class="about">${esc(w.description)}</p>` : ""}
  <p class="links">${w.site ? link(w.site, bi("Site", "サイト")) : ""}${w.demo && w.demo !== w.site ? link(w.demo, bi("Demo", "デモ")) : ""}${w.npm ? link(w.npm, "npm") : ""}${link(w.github, "GitHub")}</p>
</li>`;
const collection = () => {
  number = 0;
  const total = works.reduce((sum, g) => sum + g.works.length, 0);
  return `<article class="wall-text collection">
  <header><b lang="ja">ほかの作品</b><span>Other works</span><small>${bi(`${total} open-source projects by John Morris`, `John Morris のオープンソース作品 ${total}点`)}</small></header>
  ${works.map((g, i) => `<section><h3><i>${i + 1}</i><span class="ja" lang="ja">${g.ja}</span><span class="en">${g.en}</span><small>${g.works.length}</small></h3><ul>${g.works.map(exhibit).join("")}</ul></section>`).join("")}
</article>`;
};

export function mountPages(dialog) {
  dialog.addEventListener("click", (event) => (event.target === dialog || event.target.closest(".page-close")) && dialog.close());
  return {
    open(name) {
      dialog.innerHTML = `<div class="page-sheet"><button type="button" class="page-close" aria-label="Close 閉じる">×</button>${name === "works" ? collection() : credits()}</div>`;
      if (!dialog.open) dialog.showModal();
      dialog.querySelector(".page-sheet").scrollTop = 0;
    },
  };
}
