// 「年末年始の営業日のご案内」の PDF（nenmatsu.pdf）を作る
// 使い方（リポジトリの一番上で実行）:
//   node tools/nenmatsu/make.js            … nenmatsu.pdf を上書き
//   node tools/nenmatsu/make.js out.pdf    … 別の名前で書き出す（確認用）
// 毎年、下の OFF_FROM / OFF_TO（休み）と OPEN（営業開始日）を直して実行してください。
// デザイン：会社の案内文書の形（お客様各位・日付・差出人／題名／本文／記・表・以上）。黒1色の明朝体。
//   色付きの帯やカード・カレンダーは使わない（「AIっぽくないように」と利用者の希望。2026年12月に合意）。
// 書体は tools/shinsei-irai/fonts の BIZ UDP明朝。必要なもの: playwright（Chromium）。
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const REPO = path.join(__dirname, "..");
const OFF_FROM = "2026-12-29";   // 休みの初日
const OFF_TO   = "2027-01-02";   // 休みの最終日
const OPEN     = "2027-01-03";   // 営業を始める日
const SHOP = { name: "有限会社　松下モータース", addr: "静岡県掛川市菊浜59-1", tel: "TEL 0537-72-2583　FAX 0537-72-5067" };
const W = "日月火水木金土";
const d = (s) => new Date(s + "T00:00:00");
const ymd = (x) => `${x.getFullYear()}年${x.getMonth() + 1}月${x.getDate()}日（${W[x.getDay()]}）`;
const md = (x) => `${x.getMonth() + 1}月${x.getDate()}日（${W[x.getDay()]}）`;
function html() {
  const from = d(OFF_FROM), to = d(OFF_TO), open = d(OPEN);
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><style>
@font-face { font-family: "Min"; font-weight: 400; src: url(file://${REPO.replace(/\\/g, "/")}/shinsei-irai/fonts/biz-udpmincho-latin-400-normal.woff2) format("woff2"); unicode-range: U+0000-00FF; }
@font-face { font-family: "Min"; font-weight: 400; src: url(file://${REPO.replace(/\\/g, "/")}/shinsei-irai/fonts/biz-udpmincho-japanese-400-normal.woff2) format("woff2"); }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { width: 210mm; height: 297mm; padding: 25mm 25mm 22mm; font-family: "Min", serif; color: #111; font-size: 11pt; line-height: 2; display: flex; flex-direction: column; }
body > * { flex-shrink: 0; }
p { margin: 0; }
.top { display: flex; justify-content: space-between; }
.to { font-size: 12pt; }
.date { text-align: right; }
.from { margin-top: 2mm; text-align: right; line-height: 1.7; }
h1 { margin: 18mm 0 0; text-align: center; font-size: 18pt; font-weight: 400; letter-spacing: .3em; }
.body { margin-top: 12mm; text-indent: 1em; }
.body p + p { margin-top: 0; }
.ki { margin-top: 12mm; text-align: center; letter-spacing: .5em; }
table { margin: 8mm auto 0; border-collapse: collapse; font-size: 12pt; }
th, td { padding: 3.2mm 0; text-align: left; vertical-align: baseline; border-bottom: .25mm solid #111; }
tr:first-child th, tr:first-child td { border-top: .25mm solid #111; }
th { font-weight: 400; width: 30mm; letter-spacing: .3em; padding-left: 2mm; }
td { padding-right: 4mm; }
.sub { margin: 6mm 0 0 18mm; font-size: 10.5pt; line-height: 1.9; }
.ijo { margin-top: 10mm; text-align: right; }
</style></head><body>
<div class="top"><p class="to">お客様各位</p><p class="date">${from.getFullYear()}年${from.getMonth() + 1}月</p></div>
<p class="from">${SHOP.name}<br>${SHOP.addr}<br>${SHOP.tel}</p>
<h1>年末年始の営業日のご案内</h1>
<div class="body">
  <p>平素より松下モータースをご利用いただき、誠にありがとうございます。</p>
  <p>誠に勝手ながら、下記の期間を年末年始のお休みとさせていただきます。ご不便をおかけいたしますが、何卒よろしくお願い申し上げます。</p>
</div>
<p class="ki">記</p>
<table>
  <tr><th>休業期間</th><td>${ymd(from)}　〜　${ymd(to)}</td></tr>
  <tr><th>営業開始</th><td>${ymd(open)}より通常営業</td></tr>
</table>
<p class="sub">※お休み中にいただいたお問い合わせは、${md(open)}以降、順にご連絡いたします。<br>※お急ぎのご用件は、お休みに入る前にご連絡いただけますと助かります。</p>
<p class="ijo">以上</p>
</body></html>`;
}
(async () => {
  const out = path.resolve(process.argv[2] || path.join(__dirname, "..", "..", "nenmatsu.pdf"));
  const tmp = path.join(__dirname, "_page.html");
  fs.writeFileSync(tmp, html());
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto("file://" + tmp, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: out, format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await b.close(); fs.unlinkSync(tmp); console.log("書き出しました: " + out);
})();
