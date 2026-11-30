// 「年末年始の営業日のご案内」の PDF（nenmatsu.pdf）を作る
// 使い方（リポジトリの一番上で実行）:
//   node tools/nenmatsu/make.js            … nenmatsu.pdf を上書き
//   node tools/nenmatsu/make.js out.pdf    … 別の名前で書き出す（確認用）
// 毎年、下の OFF_FROM / OFF_TO（休み）と OPEN（営業開始日）を直して実行してください。
// 必要なもの: playwright（Chromium）。
// 書体：題名とあいさつは BIZ UDP明朝（tools/shinsei-irai/fonts）、日付と暦は BIZ UDPゴシック（tools/shako-teishutsu/fonts）。
// デザインの決まり：題名は縦書き。色は藍と、営業開始日の丸い印だけ朱。お店のふだんの定休日は分からないので、
//   暦には「休み」と「営業開始」だけを書き、ほかの日に「営業」とは書かない。
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const OFF_FROM = "2026-12-29";   // 休みの初日
const OFF_TO   = "2027-01-02";   // 休みの最終日
const OPEN     = "2027-01-03";   // 営業を始める日

const SHOP = { name: "有限会社　松下モータース", addr: "静岡県掛川市菊浜59-1", tel: "0537-72-2583" };

const W = "日月火水木金土";
const DAY = 864e5;
const d = (s) => new Date(s + "T00:00:00");
const add = (x, n) => new Date(x.getTime() + n * DAY);
const same = (a, b) => a.getTime() === b.getTime();

function html() {
  const from = d(OFF_FROM), to = d(OFF_TO), open = d(OPEN);
  // 暦：休みの初日がある週の日曜日から、2週間（営業開始日が入らなければ3週間）
  const start = add(from, -from.getDay());
  const weeks = open < add(start, 14) ? 2 : 3;
  const days = Array.from({ length: weeks * 7 }, (_, i) => add(start, i));

  const cell = (x) => {
    const off = x >= from && x <= to, op = same(x, open);
    const showMonth = same(x, start) || x.getDate() === 1;
    const cls = ["c", off ? "off" : "", op ? "open" : "", x.getDay() === 0 ? "sun" : ""].filter(Boolean).join(" ");
    return `<div class="${cls}">
      ${showMonth ? `<span class="mo">${x.getMonth() + 1}月</span>` : ""}
      <span class="dn">${x.getDate()}</span>
      ${off ? `<span class="tag">休み</span>` : ""}
      ${op ? `<span class="stamp">営業<br>開始</span>` : ""}
    </div>`;
  };
  const md = (x) => `<b>${x.getMonth() + 1}</b>月<b>${x.getDate()}</b>日<span class="wd">（${W[x.getDay()]}）</span>`;
  const mdText = (x) => `${x.getMonth() + 1}月${x.getDate()}日（${W[x.getDay()]}）`;

  return `<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><style>
@font-face { font-family: "Goth"; font-weight: 400; src: url(../shako-teishutsu/fonts/biz-udpgothic-latin-400-normal.woff2) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "Goth"; font-weight: 700; src: url(../shako-teishutsu/fonts/biz-udpgothic-latin-700-normal.woff2) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "Goth"; font-weight: 400; src: url(../shako-teishutsu/fonts/biz-udpgothic-japanese-400-normal.woff2) format("woff2"); }
@font-face { font-family: "Goth"; font-weight: 700; src: url(../shako-teishutsu/fonts/biz-udpgothic-japanese-700-normal.woff2) format("woff2"); }
@font-face { font-family: "Min"; font-weight: 400; src: url(../shinsei-irai/fonts/biz-udpmincho-latin-400-normal.woff2) format("woff2"); unicode-range: U+0000-00FF; }
@font-face { font-family: "Min"; font-weight: 400; src: url(../shinsei-irai/fonts/biz-udpmincho-japanese-400-normal.woff2) format("woff2"); }
@page { size: A4; margin: 0; }
:root {
  --ai: #1B2A4A;      /* 藍：題名・休みの日 */
  --sumi: #23272E;    /* 本文 */
  --nezu: #6A737D;    /* 補足 */
  --line: #CDD3DA;    /* 罫線 */
  --kasumi: #F1F3F6;  /* 暦の地 */
  --shu: #C23A2B;     /* 朱：営業開始の印だけ */
}
* { box-sizing: border-box; }
html, body { margin: 0; }
body { width: 210mm; height: 297mm; padding: 20mm 18mm 14mm 0; display: grid; grid-template-columns: 46mm 1fr;
  font-family: "Goth", sans-serif; color: var(--sumi); font-size: 10.5pt; line-height: 1.85;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
p { margin: 0; }

/* 左：縦書きの題名（細い藍の罫に沿わせる） */
.side { position: relative; display: flex; justify-content: center; }
.side::after { content: ""; position: absolute; top: 0; bottom: 0; right: 0; width: .5mm; background: var(--ai); }
.title { writing-mode: vertical-rl; font-family: "Min", serif; font-size: 32pt; line-height: 1.25; letter-spacing: .32em; color: var(--ai); margin: 0; }

/* 右：本文 */
.main { padding-left: 12mm; display: flex; flex-direction: column; min-height: 0; }
.greet { font-family: "Min", serif; font-size: 11.5pt; line-height: 2.05; }

.when { margin-top: 15mm; display: grid; grid-template-columns: 22mm 1fr; row-gap: 8mm; align-items: baseline; }
.when dt { font-size: 10pt; font-weight: 700; color: var(--ai); letter-spacing: .2em; padding-top: 1mm; border-top: .5mm solid var(--ai); }
.when dd { margin: 0; font-size: 13pt; color: var(--ai); line-height: 1.3; }
.when dd b { font-size: 25pt; font-weight: 700; letter-spacing: .02em; }
.when dd .wd { font-size: 11pt; color: var(--sumi); }
.when dd .to { margin: 0 3mm; font-size: 14pt; color: var(--nezu); }
.when dd small { display: block; margin-top: 2mm; font-size: 10pt; color: var(--sumi); }

/* 暦（いちばん目立たせる所） */
.cal { margin-top: 17mm; }
.cal .wk, .cal .grid { display: grid; grid-template-columns: repeat(7, 1fr); }
.cal .wk span { text-align: center; font-size: 9pt; color: var(--nezu); padding-bottom: 1.5mm; letter-spacing: .1em; }
.cal .grid { border-top: .3mm solid var(--line); border-left: .3mm solid var(--line); }
.c { position: relative; height: 28mm; border-right: .3mm solid var(--line); border-bottom: .3mm solid var(--line); background: #fff; padding: 6.2mm 2.6mm 2mm; }
.c .mo { position: absolute; top: 1.8mm; left: 2.6mm; font-size: 8pt; line-height: 1; color: var(--nezu); letter-spacing: .05em; }
.c .dn { display: block; font-size: 19pt; font-weight: 700; line-height: 1.1; color: var(--sumi); }
.c.sun .dn { color: var(--nezu); }
.c.off { background: var(--ai); }
.c.off .dn { color: #fff; }
.c.off .mo { color: rgba(255,255,255,.75); }
.c.off .tag { position: absolute; left: 2.6mm; bottom: 2.4mm; font-size: 9pt; font-weight: 700; color: #fff; letter-spacing: .2em; }
.c.open .dn { color: var(--ai); }
.c.open .stamp { position: absolute; right: 2mm; bottom: 2mm; width: 12.5mm; height: 12.5mm; border: .6mm solid var(--shu); border-radius: 50%;
  display: grid; place-items: center; text-align: center; font-size: 7.8pt; font-weight: 700; line-height: 1.15; color: var(--shu); transform: rotate(-8deg); }

.notes { margin-top: 12mm; padding: 0; list-style: none; font-size: 9.8pt; color: var(--sumi); }
.notes li { position: relative; padding-left: 4mm; }
.notes li + li { margin-top: 1.4mm; }
.notes li::before { content: ""; position: absolute; left: 0; top: .85em; width: 1.6mm; height: .3mm; background: var(--ai); }

.close { margin-top: 12mm; font-family: "Min", serif; font-size: 11.5pt; }

.foot { margin-top: auto; display: flex; justify-content: flex-end; align-items: flex-end; gap: 6mm; padding-top: 4mm; border-top: .3mm solid var(--line); }
.foot .co { text-align: right; font-size: 9.5pt; line-height: 1.7; color: var(--nezu); }
.foot .co b { display: block; font-family: "Min", serif; font-weight: 400; font-size: 13pt; color: var(--ai); letter-spacing: .08em; }
</style></head><body>
<aside class="side"><h1 class="title">年末年始の営業日のご案内</h1></aside>
<main class="main">
  <p class="greet">平素より松下モータースをご利用いただき、誠にありがとうございます。<br>誠に勝手ながら、下記の期間を年末年始のお休みとさせていただきます。</p>

  <dl class="when">
    <dt>お休み</dt>
    <dd>${md(from)}<span class="to">〜</span>${md(to)}</dd>
    <dt>営業開始</dt>
    <dd>${md(open)}から<small>通常どおり営業いたします。</small></dd>
  </dl>

  <section class="cal" aria-label="暦">
    <div class="wk">${[...W].map((w) => `<span>${w}</span>`).join("")}</div>
    <div class="grid">${days.map(cell).join("")}</div>
  </section>

  <ul class="notes">
    <li>お休み中にいただいたお問い合わせは、${mdText(open)}以降、順にご連絡いたします。</li>
    <li>お急ぎのご用件は、お休みに入る前にご連絡いただけますと助かります。</li>
  </ul>

  <p class="close">ご不便をおかけいたしますが、何卒よろしくお願い申し上げます。</p>

  <footer class="foot">
    <p class="co"><b>${SHOP.name}</b>${SHOP.addr}<br>TEL ${SHOP.tel}</p>
  </footer>
</main>
</body></html>`;
}

(async () => {
  const out = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "nenmatsu.pdf"));
  const tmp = path.join(__dirname, "_page.html");
  fs.writeFileSync(tmp, html());
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("file://" + tmp, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: out, format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await b.close();
  fs.unlinkSync(tmp);
  console.log("書き出しました: " + out);
})();
