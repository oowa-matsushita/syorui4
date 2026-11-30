// 「年末年始の営業日のご案内」の PDF（nenmatsu.pdf）を作る
// 使い方（リポジトリの一番上で実行）:
//   node tools/nenmatsu/make.js            … nenmatsu.pdf を上書き
//   node tools/nenmatsu/make.js out.pdf    … 別の名前で書き出す（確認用）
// 毎年、下の OFF_FROM / OFF_TO（休み）と OPEN（営業開始日）を直して実行してください。
// 必要なもの: playwright（Chromium）。書体は tools/shako-teishutsu/fonts の BIZ UDPゴシックを使います。
const path = require("path");
const { chromium } = require("playwright");

const OFF_FROM = "2026-12-29";   // 休みの初日
const OFF_TO   = "2027-01-02";   // 休みの最終日
const OPEN     = "2027-01-03";   // 営業を始める日

const SHOP = { name: "有限会社　松下モータース", addr: "本社：静岡県掛川市菊浜59-1", tel: "TEL 0537-72-2583" };

const W = "日月火水木金土";
const d = (s) => new Date(s + "T00:00:00");
const md = (x) => `${x.getMonth() + 1}月${x.getDate()}日（${W[x.getDay()]}）`;
const ymd = (x) => `${x.getFullYear()}年${md(x)}`;

function html() {
  const from = d(OFF_FROM), to = d(OFF_TO), open = d(OPEN);
  // カレンダー：休みの前日から営業開始日の翌日まで
  const days = [];
  for (let x = new Date(from.getTime() - 864e5); x <= new Date(open.getTime() + 864e5); x = new Date(x.getTime() + 864e5)) days.push(new Date(x));
  const cell = (x) => {
    const off = x >= from && x <= to, op = x.getTime() === open.getTime();
    const cls = off ? "off" : op ? "open" : "on";
    const lab = off ? "休み" : op ? "営業開始" : "営業";
    const wd = x.getDay() === 0 ? " sun" : x.getDay() === 6 ? " sat" : "";
    const mon = (x.getDate() === 1 || x === days[0]) ? `<span class="m">${x.getMonth() + 1}月</span>` : "";
    return `<div class="day ${cls}">${mon}<span class="dn">${x.getDate()}</span><span class="wd${wd}">${W[x.getDay()]}</span><span class="lab">${lab}</span></div>`;
  };
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><style>
@font-face { font-family: "UDG"; font-weight: 400; src: url(../shako-teishutsu/fonts/biz-udpgothic-latin-400-normal.woff2) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "UDG"; font-weight: 700; src: url(../shako-teishutsu/fonts/biz-udpgothic-latin-700-normal.woff2) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "UDG"; font-weight: 400; src: url(../shako-teishutsu/fonts/biz-udpgothic-japanese-400-normal.woff2) format("woff2"); }
@font-face { font-family: "UDG"; font-weight: 700; src: url(../shako-teishutsu/fonts/biz-udpgothic-japanese-700-normal.woff2) format("woff2"); }
@page { size: A4; margin: 0; }
:root { --ink: #1B2A4A; --text: #222831; --muted: #5F6B78; --line: #C9D0D7; --wash: #EEF2F9; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { width: 210mm; height: 297mm; padding: 18mm 18mm 13mm; font-family: "UDG", sans-serif; color: var(--text);
  font-size: 11pt; line-height: 1.8; display: flex; flex-direction: column; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body > * { flex-shrink: 0; }
p { margin: 0; }
.head { padding-bottom: 5mm; border-bottom: 1.2mm solid var(--ink); }
.head h1 { margin: 0; font-size: 26pt; line-height: 1.3; letter-spacing: .1em; color: var(--ink); }
.lead { margin-top: 9mm; }
.lead p + p { margin-top: 2mm; }
.box { margin-top: 10mm; border: .6mm solid var(--ink); border-radius: 3mm; overflow: hidden; }
.row { display: grid; grid-template-columns: 34mm 1fr; align-items: center; }
.row + .row { border-top: .3mm solid var(--line); }
.row .k { align-self: stretch; display: flex; align-items: center; justify-content: center; background: var(--ink); color: #fff; font-weight: 700; font-size: 12pt; letter-spacing: .1em; }
.row + .row .k { border-top: .3mm solid rgba(255,255,255,.25); }
.row .v { padding: 5mm 6mm; font-size: 15pt; font-weight: 700; color: var(--ink); line-height: 1.5; }
.row .v small { display: block; font-size: 10.5pt; font-weight: 400; color: var(--text); }
.cal { margin-top: 10mm; display: grid; grid-template-columns: repeat(${days.length}, 1fr); gap: 1.6mm; }
.day { position: relative; border: .3mm solid var(--line); border-radius: 2mm; text-align: center; padding: 6mm 0 2.4mm; line-height: 1.2; }
.day .m { position: absolute; top: 1.4mm; left: 0; right: 0; font-size: 8pt; color: var(--muted); }
.day .dn { display: block; font-size: 17pt; font-weight: 700; }
.day .wd { display: block; font-size: 9pt; color: var(--muted); margin-top: .8mm; }
.day .lab { display: block; margin-top: 2mm; font-size: 8.5pt; font-weight: 700; }
.day.off { background: var(--ink); border-color: var(--ink); color: #fff; }
.day.off .wd, .day.off .m { color: rgba(255,255,255,.8); }
.day.open { border: .6mm solid var(--ink); background: var(--wash); color: var(--ink); }
.day.on .lab { color: var(--muted); font-weight: 400; }
.note { margin-top: 8mm; font-size: 10pt; color: var(--muted); }
.note li + li { margin-top: 1mm; }
.thanks { margin-top: 10mm; }
.foot { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; padding-top: 3mm; border-top: .3mm solid var(--line); font-size: 9.5pt; color: var(--muted); }
.foot .co { text-align: right; color: var(--text); line-height: 1.6; }
.foot .co b { display: block; font-size: 11pt; }
</style></head><body>
<header class="head"><h1>年末年始の営業日のご案内</h1></header>
<div class="lead">
  <p>平素より松下モータースをご利用いただき、誠にありがとうございます。</p>
  <p>誠に勝手ながら、下記の期間を年末年始のお休みとさせていただきます。</p>
</div>
<section class="box">
  <div class="row"><div class="k">お休み</div><div class="v">${ymd(from)} 〜 ${ymd(to)}</div></div>
  <div class="row"><div class="k">営業開始</div><div class="v">${ymd(open)}から<small>通常どおり営業いたします。</small></div></div>
</section>
<div class="cal">${days.map(cell).join("")}</div>
<ul class="note">
  <li>お休み中にいただいたお問い合わせは、${md(open)}以降、順にご連絡いたします。</li>
  <li>お急ぎのご用件は、お休みに入る前にご連絡いただけますと助かります。</li>
</ul>
<p class="thanks">ご不便をおかけいたしますが、何卒よろしくお願い申し上げます。</p>
<footer class="foot">
  <p>ご不明な点は、担当スタッフまでお気軽にお問い合わせください。</p>
  <p class="co"><b>${SHOP.name}</b>${SHOP.addr}<br>${SHOP.tel}</p>
</footer>
</body></html>`;
}

(async () => {
  const fs = require("fs");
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
