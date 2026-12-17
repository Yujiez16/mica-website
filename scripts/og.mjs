// Makes the link-preview images (WhatsApp, LinkedIn, etc.) in images/og from the phone images.
// Run from the repo root: node scripts/og.mjs   (needs Playwright with Chromium; the site build does not use it)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const font = readFileSync('assets/geist.woff2').toString('base64');
const img = (m) => `data:image/webp;base64,${readFileSync(`images/phones/${m}.webp`).toString('base64')}`;
const LINEUP = ['13-midnight', '14-purple', '15-pink', '16pro-desert', '17promax-orange'];
const CARDS = [
  ['home-en', 'Wholesale used<br>iPhones from<br>Hong Kong', LINEUP],
  ['home-zh', '香港二手<br>iPhone 批发', LINEUP],
  ['iphone-17-en', 'Wholesale used<br>iPhone 17', ['17promax-orange']],
  ['iphone-17-zh', 'iPhone 17<br>二手批发', ['17promax-orange']],
  ['iphone-16-en', 'Wholesale used<br>iPhone 16', ['16pro-desert']],
  ['iphone-16-zh', 'iPhone 16<br>二手批发', ['16pro-desert']],
  ['iphone-15-en', 'Wholesale used<br>iPhone 15', ['15-pink']],
  ['iphone-15-zh', 'iPhone 15<br>二手批发', ['15-pink']],
  ['iphone-14-en', 'Wholesale used<br>iPhone 14', ['14-purple']],
  ['iphone-14-zh', 'iPhone 14<br>二手批发', ['14-purple']],
  ['iphone-12-13-en', 'Wholesale used<br>iPhone 12 &amp; 13', ['13-midnight']],
  ['iphone-12-13-zh', 'iPhone 12 / 13<br>二手批发', ['13-midnight']],
];
const sub = (id) => (id.endsWith('zh') ? '已分级 · 已查 IMEI · 香港观塘看货' : 'Graded · IMEI-checked · Kwun Tong, Hong Kong');

const html = (title, models, id) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Geist; src: url(data:font/woff2;base64,${font}); }
* { box-sizing: border-box; } body { margin: 0; }
.card { width: 1200px; height: 630px; display: flex; align-items: center; padding: 0 0 0 80px; overflow: hidden; font-family: Geist, "PingFang SC", "Noto Sans CJK SC", sans-serif; color: #09090b;
  background: radial-gradient(520px 520px at 82% 30%, rgb(56 189 248 / .22), transparent), radial-gradient(420px 420px at 10% 90%, rgb(167 139 250 / .14), transparent), #fafafa; }
.text { flex: 1; min-width: 0; }
.brand { display: flex; align-items: center; gap: 14px; margin-bottom: 56px; }
.brand svg { width: 54px; height: 48px; fill: none; stroke: #09090b; stroke-width: 6.5; }
.brand b { display: block; font-size: 27px; letter-spacing: .22em; font-weight: 600; } .brand span { display: block; font-size: 13px; letter-spacing: .5em; color: #5f5f69; margin-top: 4px; }
h1 { font-size: ${models.length > 1 ? 60 : 70}px; word-break: keep-all; line-height: 1.05; letter-spacing: -.035em; margin: 0 0 26px; font-weight: 650; }
p { font-size: 26px; color: #5f5f69; margin: 0; }
.art { width: ${models.length > 1 ? 560 : 420}px; height: 630px; display: flex; align-items: center; justify-content: center; perspective: 1600px; }
.art img { height: ${models.length > 1 ? 330 : 470}px; margin-left: ${models.length > 1 ? -62 : 0}px; transform: ${models.length > 1 ? 'rotateY(-24deg)' : 'rotate(-8deg)'}; filter: drop-shadow(-14px 26px 26px rgb(0 0 0 / .22)); }
.art img:first-child { margin-left: 0; }
</style><div class="card"><div class="text"><div class="brand"><svg viewBox="0 0 100 90"><path d="M8 5 50 40 92 5 97 84 79 86 76 34 50 58 24 34 21 86 3 84Z"/></svg><div><b>MICA</b><span>SUPPLY</span></div></div>
<h1>${title}</h1><p>${sub(id)}</p></div><div class="art">${models.map((m) => `<img src="${img(m)}">`).join('')}</div></div>`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [id, title, models] of CARDS) {
  await p.setContent(html(title, models, id));
  await p.waitForTimeout(200);
  await p.screenshot({ path: `images/og/${id}.jpg`, type: 'jpeg', quality: 86 });
}
await b.close();
