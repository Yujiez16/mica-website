// Builds the site: src/pages/*.html + src/layout.html + data/stock.json -> *.html in the repo root.
// Usage: node build.mjs          (use data/stock.json as is)
//        node build.mjs --fetch  (refresh data/stock.json from the Google Sheet first)
// No dependencies. Vercel serves the generated files as they are.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { phone, lineup } from './src/devices.mjs';

const SITE = 'https://www.micasupply.ca';
// Minimum order per model shown on the site. Change here, then rebuild.
const MOQ = 10;
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTSoZI9IcCIFcmpdbm-SFEq0EuruwdyA6gow1DcYw05LCq3iv4Akps7DJ8ZSvRA0NHiYOKV8MGoFdDZ/pub?output=csv';
const CONDITIONS = {
  new: ['Sealed new', 'NewCondition'],
  nib: ['Factory new', 'NewCondition'],
  '14day': ['14-day', 'UsedCondition'],
  activated: ['Activated', 'UsedCondition'],
  cpo: ['CPO', 'RefurbishedCondition'],
  'a+': ['Grade A+', 'UsedCondition'],
  aplus: ['Grade A+', 'UsedCondition'],
  a: ['Grade A', 'UsedCondition'],
  b: ['Grade B', 'UsedCondition'],
  c: ['Grade C', 'UsedCondition'],
  pulls: ['Working pull', 'UsedCondition'],
  parts: ['For parts', 'DamagedCondition'],
};

// ---------- data ----------

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  const keys = head.map((h) => h.trim().toLowerCase());
  return body
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()])))
    .filter((r) => r.name);
}

async function fetchStock() {
  try {
    const res = await fetch(SHEET_URL, { redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseCsv(await res.text());
    if (!items.length) throw new Error('sheet is empty');
    writeFileSync('data/stock.json', JSON.stringify(items, null, 2) + '\n');
    console.log(`stock: ${items.length} rows from Google Sheet`);
  } catch (err) {
    console.warn(`stock: kept data/stock.json (${err.message})`);
  }
}

// ---------- rendering ----------

// The five series pages, newest first: home page cards and the footer's Stock column. Each gets a drawn phone in its colours.
// LinkedIn company page URL. Empty hides the icon in the footer; paste the page link here and rebuild.
const LINKEDIN = 'https://www.linkedin.com/company/mica-supply-ltd/';
const SERIES_PAGES = ['used-iphone-17-wholesale.html', 'used-iphone-16-wholesale.html', 'used-iphone-15-wholesale.html', 'used-iphone-14-wholesale.html', 'used-iphone-12-13-wholesale.html'];
// Phone image per series name in the stock (group rows on stock tables).
const SERIES_IMG = { 'iPhone 17 series': '17promax-orange', 'iPhone 16 series': '16pro-desert', 'iPhone 15 series': '15-pink', 'iPhone 14 series': '14-purple', 'iPhone 13 series': '13-midnight' };
const SERIES_ART = { 'used-iphone-17-wholesale.html': '17promax-orange', 'used-iphone-16-wholesale.html': '16pro-desert', 'used-iphone-15-wholesale.html': '15-pink', 'used-iphone-14-wholesale.html': '14-purple', 'used-iphone-12-13-wholesale.html': '13-midnight' };

const T = {
  en: {
    lang: 'en',
    prefix: '/',
    nav: [['products.html', 'Stock'], ['hardware.html', 'Hardware'], ['about.html', 'About'], ['faq.html', 'FAQ'], ['contact.html', 'Contact'], ['contact.html?type=sell', 'Sell to us']],
    footer: [['/compliance.html', 'Compliance'], ['/privacy.html', 'Privacy'], ['/terms.html', 'Terms']],
    foot: {
      cols: [
        ['Stock', [...SERIES_PAGES.map((f) => [f, null]), ['hardware.html', 'Enterprise hardware'], ['products.html', 'Full stock list']]],
        ['Buying', [['contact.html', 'Get a quote'], ['contact.html?type=sell', 'Sell to us'], ['about.html#grading', 'Grading'], ['hong-kong-iphone-wholesale.html', 'Visit our office'], ['used-iphone-wholesale-dubai.html'], ['used-iphone-wholesale-africa.html'], ['used-iphone-wholesale-usa-canada.html'], ['used-iphone-wholesale-latin-america.html'], ['faq.html', 'FAQ'], ['/stock.csv', 'Stock list (CSV)']]],
        ['Company', [['about.html', 'About'], ['compliance.html', 'Export compliance'], ['privacy.html', 'Privacy'], ['terms.html', 'Terms']]],
      ],
      hk: 'Hong Kong office', hkV: 'Kwun Tong, Kowloon', hours: 'Mon–Sat 12:00–19:00 HKT, visits by appointment',
      ca: 'Registered office', caV: 'Vancouver, BC, Canada',
      qr: 'Scan to chat on WhatsApp',
    },
    seriesFrom: (n, p) => `${n} model${n === 1 ? '' : 's'}${p ? ` · from ${p}` : ''}`,
    quote: 'Get a quote',
    theme: 'Switch light or dark',
    th: ['Model', 'Condition', 'Details', 'Availability', 'Ref. price (USD)', 'Qty (pcs)'],
    copy: 'Copy price list', copied: 'Copied ✓',
    add: 'Add', added: 'Added', remove: 'Remove',
    sell: 'Sell to us',
    csv: 'Download stock (CSV)',
    search: 'Search models, e.g. 15 Pro 256',
    noMatch: 'No matching models. Try fewer words, or ask us for it.',
    more: 'Show more (<b>0</b> left)',
    terms: [`Wholesale only`, `MOQ ${MOQ} units per model`, `Tiered pricing by volume`, `Prices in USD`],
    trustSell: [['building', 'Direct buyer', 'We buy bulk lots directly, no marketplace fees'], ['clock', 'Offer within 24 hours', 'Send your list, get a price'], ['truck', 'Pickup arranged', 'We manage freight from North America']],
    trust: [['video', 'See before you pay', 'Live video, or in person in Hong Kong'], ['scan', 'Graded at source', 'Every unit graded and IMEI-checked'], ['truck', 'Pickup in Hong Kong or Texas', 'Texas for buyers in the Americas']],
    bar: { one: 'selected', many: 'selected', clear: 'Clear', go: 'Request quote' },
    all: 'All',
    empty: 'Stock changes weekly. <a class="link" href="contact.html">Ask for the current list</a>.',
    onRequest: 'On request',
    live: 'Live inventory', updated: 'Updated hourly', lead: 'Ready for pickup', leadV: '1 business day', reply: 'Quote response', replyV: 'Under 24 hours',
    models: (n) => `${n} model${n === 1 ? '' : 's'}`,
    browse: 'Browse',
    home: 'Home', stock: 'Stock',
    f: { models: 'Models in stock', from: 'From (USD)', moq: 'Units MOQ per model', ships: 'Business day to pickup', shipsV: '1', texas: 'Goods leave from', texasV: 'Texas', grades: 'Grades: ' },
    series: (s) => s,
    cats: { hardware: 'Enterprise hardware', phone: 'Phones & tablets', gpu: 'GPU accelerators', cpu: 'Server CPUs', memory: 'Memory', storage: 'Storage', networking: 'Network cards', other: 'Other hardware' },
    groups: { gpu: 'GPU', cpu: 'CPU', memory: 'Memory', storage: 'Storage', networking: 'Networking', other: 'Other' },
    conditions: {},
    avail: {},
  },
  zh: {
    lang: 'zh',
    prefix: '/zh/',
    nav: [['products.html', '库存'], ['hardware.html', '企业硬件'], ['about.html', '关于我们'], ['faq.html', '常见问题'], ['contact.html', '联系'], ['contact.html?type=sell', '卖货给我们']],
    footer: [['/zh/compliance.html', '出口合规'], ['/zh/privacy.html', '隐私政策'], ['/zh/terms.html', '服务条款']],
    foot: {
      cols: [
        ['库存', [...SERIES_PAGES.map((f) => [f, null]), ['hardware.html', '企业硬件'], ['products.html', '全部库存']]],
        ['采购', [['contact.html', '获取报价'], ['contact.html?type=sell', '卖货给我们'], ['about.html#grading', '成色标准'], ['hong-kong-iphone-wholesale.html', '到香港看货'], ['used-iphone-wholesale-dubai.html'], ['used-iphone-wholesale-africa.html'], ['used-iphone-wholesale-usa-canada.html'], ['used-iphone-wholesale-latin-america.html'], ['faq.html', '常见问题'], ['/stock.csv', '库存表（CSV）']]],
        ['公司', [['about.html', '关于我们'], ['compliance.html', '出口合规'], ['privacy.html', '隐私政策'], ['terms.html', '服务条款']]],
      ],
      hk: '香港办公室', hkV: '九龙观塘', hours: '周一至周六 12:00–19:00 HKT，可预约看货',
      ca: '公司注册地', caV: '加拿大 BC 省温哥华',
      qr: '扫码用 WhatsApp 联系',
    },
    seriesFrom: (n, p) => `${n} 个型号${p ? ` · ${p} 起` : ''}`,
    quote: '获取报价',
    theme: '切换浅色/深色',
    th: ['型号', '成色', '说明', '供货', '参考价（美元）', '数量（台）'],
    copy: '复制英文报价', copied: '已复制 ✓',
    add: '加入询价', added: '已加入', remove: '移除',
    sell: '卖货给我们',
    csv: '下载库存表（CSV）',
    search: '搜索型号，如 15 Pro 256',
    noMatch: '没有匹配的型号。少输几个词试试，或直接问我们。',
    more: '显示更多（还有 <b>0</b> 款）',
    terms: ['仅限批发', `每款起订 ${MOQ} 台`, '按数量阶梯报价', '美元结算'],
    trustSell: [['building', '直接收购', '我们直接收批量货，没有平台佣金'], ['clock', '24 小时内报价', '发清单给我们，马上出价'], ['truck', '安排提货', '北美提货物流由我们负责']],
    trust: [['video', '先验货再付款', '视频验货，或到香港现场看货'], ['scan', '源头分级', '逐台分级并检查 IMEI'], ['truck', '香港或德州提货', '美洲买家在德州提货']],
    bar: { one: '个已选', many: '个已选', clear: '清空', go: '提交询价' },
    all: '全部',
    empty: '库存每周更新。<a class="link" href="contact.html">联系我们获取最新清单</a>。',
    onRequest: '询价',
    live: '实时库存', updated: '每小时更新', lead: '现货可提', leadV: '1 个工作日', reply: '报价回复', replyV: '24 小时内',
    models: (n) => `${n} 个型号`,
    browse: '分类浏览',
    home: '首页', stock: '库存',
    f: { models: '现货型号', from: '最低价（美元）', moq: '每款起订（台）', ships: '个工作日内可提货', shipsV: '1', texas: '出货地', texasV: '德州', grades: '成色：' },
    series: (s) => s.replace(/ series$/, ' 系列').replace('Samsung Galaxy', '三星 Galaxy').replace('Google Pixel', '谷歌 Pixel'),
    cats: { hardware: '企业硬件', phone: '手机和平板', gpu: 'GPU 加速卡', cpu: '服务器 CPU', memory: '内存', storage: '存储', networking: '网卡', other: '其他硬件' },
    groups: { gpu: 'GPU', cpu: 'CPU', memory: '内存', storage: '存储', networking: '网卡', other: '其他' },
    conditions: { 'Sealed new': '全新未激活', 'Factory new': '原厂全新', '14-day': '14 天退货机', CPO: '官方翻新 CPO', 'Grade A+': 'A+ 级', 'Grade A': 'A 级', 'Grade B': 'B 级', 'Grade C': 'C 级', 'Working pull': '拆机件', 'For parts': '配件机', Activated: '已激活' },
    avail: { available: '现货', 'on allocation': '配额中', 'high volume': '大量现货', 'compliance review': '合规审核中', 'on request': '询价' },
  },
};

const BADGE = { new: 'g-new', nib: 'g-new', cpo: 'g-cpo', '14day': 'g-cpo', activated: 'g-cpo', 'a+': 'g-a', aplus: 'g-a', a: 'g-a', b: 'g-b', c: 'g-c', parts: 'g-parts', pulls: 'g-pull' };

const ICONS = {
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  gpu: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/><path d="M6 18v2M18 18v2"/>',
  memory: '<path d="M6 19v-3M10 19v-3M14 19v-3M18 19v-3M8 11V9M16 11V9M12 11V9"/><rect width="20" height="10" x="2" y="6" rx="1"/>',
  storage: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  networking: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>',
  other: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
};
// Line drawing of a phone with more wear marks per grade, used in the grading guide on About.
const WEAR = {
  a: 'M47 84l3-2',
  b: 'M16 30l9-5M31 60l7 4M47 84l3-2M5.5 22v6',
  c: 'M16 30l9-5M31 60l7 4M14 72l16-11M35 22l11 9M5.5 22v8M54.5 60v7M47 92q5-1 6-6M22 45l5 2',
};
const gradeArt = (g) => `<svg viewBox="0 0 60 100" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="4" y="2" width="52" height="96" rx="10"/><rect x="9" y="10" width="42" height="80" rx="4" opacity=".45"/><path d="M25 6h10" opacity=".6"/><path class="wear" d="${WEAR[g]}"/></svg>`;

const icon = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (s) => s.toLowerCase().replace(/["']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const condition = (c) => CONDITIONS[(c || '').toLowerCase()] || [c || '', 'UsedCondition'];
const specValues = (s) => (s || '').split('|').map((p) => p.split(':').slice(1).join(':').trim() || p.trim()).filter(Boolean);
const category = (item) => (item.category || 'other').toLowerCase().trim();
const isMobile = (item) => ['phone', 'tablet'].includes(category(item));
const isAvailable = (a) => /avail|volume|stock/i.test(a || '');
// Optional "qty" column in the Sheet: units ready to ship. Tables show it once any row has one.
const quantity = (item) => (item.qty || item.quantity || '').trim();
const brand = (item) => (item.specs.match(/brand\s*:\s*([^|]+)/i)?.[1] || item.name.split(' ')[0]).trim();

// Chinese wording for the short phone descriptions in the Sheet. Longer phrases first.
// A "description_zh" column in the Sheet overrides this for any row.
const ZH_PHRASES = [
  [/carrier[- ]unlocked/gi, '运营商无锁'], [/unlocked/gi, '无锁'], [/locked/gi, '有锁'],
  [/grade\s*a\+/gi, 'A+ 级'], [/grade\s*([abc])\b/gi, (_, g) => `${g.toUpperCase()} 级`],
  [/activated/gi, '已激活'], [/factory sealed/gi, '原厂密封'], [/certified pre-owned/gi, '官方认证翻新'],
  [/US\/Global spec/gi, '美版/国际版'], [/near-flawless/gi, '近乎完美'], [/like-new/gi, '接近全新'],
  [/wi-?fi model/gi, 'WiFi 版'], [/working pull/gi, '拆机件'], [/on request/gi, '询价'],
];
function zhText(s) {
  let out = ZH_PHRASES.reduce((acc, [re, to]) => acc.replace(re, to), s);
  out = out.replace(/\s*,\s*/g, '，').replace(/\.(\s+|$)/g, '。').replace(/。$/, '');
  return out;
}

function details(item, lang = 'en') {
  if (isMobile(item) && item.description) {
    if (lang !== 'zh') return item.description;
    return item.description_zh || zhText(item.description);
  }
  return specValues(item.specs).join(' · ');
}

function select(stock, cats, featured) {
  return stock
    .filter((i) => cats.includes(category(i)))
    .filter((i) => !featured || i.featured === '1')
    .sort((a, b) => (Number(a.sort) || 99) - (Number(b.sort) || 99));
}

// "iPhone 16 Pro Max 256GB Grade A" -> bold model, lighter capacity and grade.
function modelName(name) {
  const m = name.match(/^(.*?)\s+(\d+\s?(?:GB|TB)\b.*)$/i);
  return m ? `<span class="m-base">${esc(m[1])}</span> <span class="m-var">${esc(m[2])}</span>` : esc(name);
}

function stockTable(items, t, opts) {
  if (!items.length) return `<p class="muted">${t.empty}</p>`;
  const id = `stock-${opts.id}`;
  const group = (i) => (opts.tabs === 'series' ? slug(series(i)) : opts.tabs === 'brand' ? slug(brand(i)) : category(i));
  const label = (g, i) => (opts.tabs === 'series' ? t.series(series(i)) : opts.tabs === 'brand' ? brand(i) : t.groups[g] || g);
  let tabs = '';
  if (opts.tabs) {
    const groups = new Map();
    items.forEach((i) => { const g = group(i); groups.set(g, { label: label(g, i), key: series(i), n: (groups.get(g)?.n || 0) + 1 }); });
    const ordered = opts.tabs === 'series' ? [...groups].sort((a, b) => bySeries(a[1].key, b[1].key)) : [...groups];
    if (groups.size > 1) {
      tabs = `<div class="tabs" role="tablist" data-tabs="${id}"><button value="all" aria-selected="true">${t.all}<span class="count">${items.length}</span></button>`
        + ordered.map(([g, v]) => `<button value="${g}" aria-selected="false">${esc(v.label)}<span class="count">${v.n}</span></button>`).join('')
        + '</div>';
    }
  }
  const hasPrice = items.some((i) => i.price);
  // Series view: newest series first, rows with units first, then the Sheet's order, with a light header row per series.
  if (opts.tabs === 'series') items = [...items].sort((a, b) => bySeries(series(a), series(b)) || (parseInt(quantity(b), 10) > 0) - (parseInt(quantity(a), 10) > 0));
  const hasQty = items.some(quantity);
  const cols = 5 + hasPrice + hasQty;
  let last = null;
  const rows = items.map((i) => {
    const g = group(i);
    const head = opts.tabs === 'series' && g !== last ? `<tr class="grp" data-group="${g}"><td colspan="${cols}">${SERIES_IMG[series(i)] ? phone(SERIES_IMG[series(i)]) : ''}${esc(label(g, i))}</td></tr>\n` : '';
    last = g;
    const cond = condition(i.condition)[0];
    const avail = i.availability || 'On request';
    const availText = t.avail[avail.toLowerCase()] || avail;
    const dot = isAvailable(avail) ? 'on' : 'warn';
    // The price cell takes a number ("$195") or a word such as "Quote"; words are translated on Chinese pages.
    const priceText = t.lang === 'zh' && /^(quote|call|on request)$/i.test(i.price || '') ? '询价' : i.price || '–';
    const price = hasPrice ? `<td class="price">${esc(priceText)}</td>` : '';
    const qty = hasQty ? `<td class="qty${quantity(i) ? '' : ' none'}" data-label="${t.th[5]}">${esc(quantity(i) || '–')}</td>` : '';
    return `${head}<tr id="${slug(i.name)}" data-group="${g}"><td class="model"><a href="contact.html?pn=${encodeURIComponent(i.name)}" data-track="quote_click">${modelName(i.name)}</a></td><td class="cond"><span class="badge ${BADGE[(i.condition || '').toLowerCase()] || 'g-pull'}">${esc(t.conditions[cond] || cond)}</span></td><td class="details${isMobile(i) ? '' : ' mono'}">${esc(details(i, t.lang))}</td><td class="avail"><span><span class="dot ${dot}"></span>${esc(availText)}</span></td>${qty}${price}<td class="act"><button type="button" class="btn sm add" data-add="${esc(i.name)}" aria-pressed="false"><span class="off">+ ${t.add}</span><span class="on">✓ ${t.added}</span><span class="rm">✕ ${t.remove}</span></button></td></tr>`;
  });
  // Long lists get a search box and a "show more" button (site.js); without JS every row shows.
  const long = opts.tabs && items.length > 12;
  const search = long ? `<label class="search">${icon('search')}<input type="search" data-search="${id}" placeholder="${t.search}" aria-label="${t.search}"></label>` : '';
  // Copies the rows in view as a plain English price list for WhatsApp (site.js).
  const copy = long && opts.tabs === 'series' ? `<button type="button" class="btn sm" data-copylist="${id}" data-moq="${MOQ}" data-done="${t.copied}">${t.copy}</button>` : '';
  const toolbar = `<div class="toolbar">${search}${tabs}<div class="tool-end">${copy}<a class="btn sm ghost" href="/stock.csv" download data-track="csv_download">${icon('file')}${t.csv}</a></div></div>`;
  const after = long ? `<p class="no-match" data-none="${id}" hidden>${t.noMatch}</p><div class="more-rows" data-more="${id}" hidden><button type="button" class="btn sm">${t.more}</button></div>` : '';
  const terms = opts.terms ? `<div class="terms">${t.terms.map((x) => `<span>${x}</span>`).join('')}</div>` : '';
  return `${terms}${toolbar}<div class="card table-card"><div class="table-scroll"><table id="${id}" class="stock"${long ? ' data-limit' : ''}>
<thead><tr><th>${t.th[0]}</th><th>${t.th[1]}</th><th class="details">${t.th[2]}</th><th>${t.th[3]}</th>${hasQty ? `<th>${t.th[5]}</th>` : ''}${hasPrice ? `<th>${t.th[4]}</th>` : ''}<th></th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody>
</table></div>${after}</div>`;
}

function trustBar(t, sell) {
  return `<div class="trustbar card glass"${sell ? ' data-mode="sell" hidden' : ' data-mode="buy"'}>${(sell ? t.trustSell : t.trust).map(([ic, a, b]) => `<div><span class="icon-box">${icon(ic)}</span><span><strong>${a}</strong><small>${b}</small></span></div>`).join('')}</div>`;
}

function quoteBar(t) {
  return `<div class="quotebar" id="quotebar" hidden data-one="${t.bar.one}" data-many="${t.bar.many}"><span class="qb-count"><b>0</b> <span></span></span><button type="button" class="btn sm ghost" data-clear>${t.bar.clear}</button><a class="btn sm primary" href="${t.prefix}contact.html?cart=1" data-track="cart_submit">${t.bar.go}${icon('arrow', 'arrow')}</a></div>`;
}

// Phone series shown in the hero panel, e.g. "iPhone 15 Pro Max 256GB" -> "iPhone 15 series".
function series(item) {
  const n = item.name;
  let m;
  if (/^iPhone\s+Air/i.test(n)) return 'iPhone Air';
  if ((m = n.match(/^iPhone\s+(\d+|SE)/i))) return `iPhone ${m[1]} series`;
  if (/^iPad/i.test(n)) return 'iPad';
  if (/galaxy|samsung/i.test(n)) return 'Samsung Galaxy';
  if (/pixel/i.test(n)) return 'Google Pixel';
  return brand(item);
}

// Newest iPhone first (iPhone Air sits with the 17 line), then other series by name.
function bySeries(a, b) {
  const num = (s) => (/^iPhone Air/.test(s) ? 17.5 : Number(/^iPhone (\d+)/.exec(s)?.[1]) || 0);
  return num(b) - num(a) || a.localeCompare(b);
}

// Search landing pages: one page per buyer search (series, grade, locked, Hong Kong visit, bulk, supplier, region).
// Each has a page in src/pages and src/pages/zh; `filter` picks its rows from the stock.
const gradeOf = (i) => (i.condition || '').toLowerCase();
const isLocked = (i) => /\blocked\b/i.test(`${i.name} ${i.description}`);
const seriesNo = (i) => Number(/^iPhone\s+(\d+)/i.exec(i.name)?.[1]) || 0;
const LANDINGS = [
  { file: 'used-iphone-17-wholesale.html', filter: (i) => ['iPhone 17 series', 'iPhone Air'].includes(series(i)), en: 'iPhone 17 & Air', zh: 'iPhone 17 / Air' },
  { file: 'used-iphone-16-wholesale.html', filter: (i) => series(i) === 'iPhone 16 series', en: 'iPhone 16', zh: 'iPhone 16' },
  { file: 'used-iphone-15-wholesale.html', filter: (i) => series(i) === 'iPhone 15 series', en: 'iPhone 15', zh: 'iPhone 15' },
  { file: 'used-iphone-14-wholesale.html', filter: (i) => series(i) === 'iPhone 14 series', en: 'iPhone 14', zh: 'iPhone 14' },
  { file: 'used-iphone-12-13-wholesale.html', filter: (i) => ['iPhone 12 series', 'iPhone 13 series'].includes(series(i)), en: 'iPhone 12 & 13', zh: 'iPhone 12 / 13' },
  { file: 'grade-a-used-iphones.html', filter: (i) => ['a', 'a+', 'aplus'].includes(gradeOf(i)), en: 'Grade A', zh: 'A 级' },
  { file: 'grade-b-c-used-iphones.html', filter: (i) => ['b', 'c'].includes(gradeOf(i)), en: 'Grade B & C', zh: 'B / C 级' },
  { file: 'locked-iphones-wholesale.html', filter: isLocked, en: 'Locked & activated', zh: '有锁 / 已激活' },
  { file: 'hong-kong-iphone-wholesale.html', filter: () => true, en: 'Visit us in Hong Kong', zh: '香港上门看货' },
  { file: 'bulk-used-iphones.html', filter: () => true, en: 'Buying in bulk', zh: '批量采购' },
  { file: 'used-iphone-supplier-hong-kong.html', filter: () => true, en: 'Checking a supplier', zh: '核实供应商' },
  // Buyer regions. Import rules on these pages were checked in December 2026.
  { file: 'used-iphone-wholesale-dubai.html', filter: () => true, en: 'Dubai & UAE', zh: '迪拜 / 阿联酋' },
  { file: 'used-iphone-wholesale-africa.html', filter: (i) => seriesNo(i) >= 12 && seriesNo(i) <= 15, en: 'Africa', zh: '非洲' },
  { file: 'used-iphone-wholesale-nigeria.html', filter: (i) => seriesNo(i) >= 12 && seriesNo(i) <= 16, en: 'Nigeria', zh: '尼日利亚' },
  { file: 'used-iphone-wholesale-kenya.html', filter: (i) => seriesNo(i) >= 12 && seriesNo(i) <= 15 && !isLocked(i), en: 'Kenya', zh: '肯尼亚' },
  { file: 'used-iphone-wholesale-usa-canada.html', filter: () => true, en: 'USA & Canada', zh: '美国 / 加拿大', texas: true },
  { file: 'used-iphone-wholesale-latin-america.html', filter: (i) => seriesNo(i) >= 12 && seriesNo(i) <= 16 && !isLocked(i), en: 'Latin America', zh: '拉美', texas: true },
];
const landing = (file) => LANDINGS.find((l) => l.file === file);
const priceNum = (i) => Number(String(i.price || '').replace(/[$,\s]/g, '')) || null;
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// Key numbers for a landing page, from the live stock: models, grades, lowest price, MOQ, and days to pickup in Hong Kong
// (or Texas, where buyers in the Americas collect).
function facts(items, t, texas) {
  const prices = items.map(priceNum).filter(Boolean);
  const grades = [...new Set(items.map((i) => condition(i.condition)[0]))];
  const cells = [
    [String(items.length), t.f.models],
    [prices.length ? usd(Math.min(...prices)) : t.onRequest, t.f.from],
    [String(MOQ), t.f.moq],
    texas ? [t.f.texasV, t.f.texas] : [t.f.shipsV, t.f.ships],
  ];
  return `<section class="stats facts">${cells.map(([v, l]) => `<div><div class="stat-num">${esc(v)}</div><div class="stat-label">${l}</div></div>`).join('')}</section>`
    + `<p class="muted facts-note">${t.f.grades}${grades.map((g) => esc(t.conditions[g] || g)).join(' · ')}</p>`;
}

// "Browse by" links: every landing page except the current one.
function browse(t, current) {
  const links = LANDINGS.filter((l) => l.file !== current).map((l) => `<a href="${t.prefix}${l.file}">${esc(l[t.lang])}</a>`);
  return `<nav class="browse" aria-label="${t.browse}"><span>${t.browse}</span>${links.join('')}</nav>`;
}

// Dotted world map with the trade lanes the site describes: sourcing in North America and Europe,
// hub in Hong Kong, buyers in the UAE and Southeast Asia. Dots from the dotted-map package, baked in src/worldmap.txt.
const HUBS = {"na": [24.5, 19.1], "eu": [58, 14.7], "hk": [93.5, 26.0], "uae": [74, 25.1], "sea": [89.5, 32.9]};
function worldMap() {
  const dots = readFileSync('src/worldmap.txt', 'utf8').trim();
  const arc = ([x1, y1], [x2, y2], lift) => `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`;
  const lanes = [[HUBS.na, HUBS.hk, 16], [HUBS.eu, HUBS.hk, 9], [HUBS.hk, HUBS.uae, 7], [HUBS.hk, HUBS.sea, 4]];
  const pins = Object.entries(HUBS).map(([k, [x, y]]) => `<circle cx="${x}" cy="${y}" r="${k === 'hk' ? 1.3 : 0.9}" class="${k === 'hk' ? 'hub' : 'pin'}"/>`).join('');
  return `<svg class="worldmap" viewBox="0 0 111 56" aria-hidden="true"><path class="dots" d="${dots}"/>${lanes.map(([a, b, l]) => `<path class="lane" d="${arc(a, b, l)}"/>`).join('')}${pins}<circle class="ring" cx="${HUBS.hk[0]}" cy="${HUBS.hk[1]}" r="1.3"/></svg>`;
}

function inventoryPanel(stock, t) {
  const groups = new Map();
  stock.filter(isMobile).forEach((i) => {
    const k = series(i);
    const g = groups.get(k) || { items: [], badges: new Map() };
    g.items.push(i);
    g.badges.set(i.condition, condition(i.condition)[0]);
    groups.set(k, g);
  });
  const sorted = [...groups].sort((a, b) => bySeries(a[0], b[0]));
  const phones = stock.filter(isMobile).length || 1;
  const rows = sorted.map(([name, g]) => {
    const on = g.items.some((i) => isAvailable(i.availability));
    const share = Math.max(4, Math.round((g.items.length / phones) * 100));
    const badges = [...g.badges].map(([c, label]) => `<span class="badge ${BADGE[(c || '').toLowerCase()] || 'g-pull'}">${esc(t.conditions[label] || label)}</span>`).join('');
    return `<li>${icon('phone')}<span class="grow">${esc(t.series(name))}<span class="sub">${badges}</span><span class="share" title="${share}%"><i style="width:${share}%"></i></span></span><span class="state"><span class="dot ${on ? 'on' : 'warn'}"></span>${t.models(g.items.length)}</span></li>`;
  });
  const hw = stock.filter((i) => !isMobile(i));
  rows.push(`<li class="hw">${icon('cpu')}<span class="grow"><a href="${t.prefix}hardware.html">${t.cats.hardware}</a></span><span class="state"><span class="dot ${hw.some((i) => isAvailable(i.availability)) ? 'on' : 'warn'}"></span>${t.models(hw.length)}</span></li>`);
  return `<div class="card panel glass">
<div class="panel-head"><span>${t.live}</span><span class="muted"><span class="dot live"></span>${t.updated}</span></div>
<ul>${rows.join('')}</ul>
<div class="panel-foot"><div>${t.lead}<strong>${t.leadV}</strong></div><div>${t.reply}<strong>${t.replyV}</strong></div></div>
</div>`;
}

// Home page live inventory: one card per series page (drawn phone, live model count, lowest price), then hardware.
function seriesCards(stock, t) {
  const phones = select(stock, ['phone', 'tablet']);
  const card = (href, art, name, items) => {
    const prices = items.map(priceNum).filter(Boolean);
    const on = items.some((i) => isAvailable(i.availability));
    return `<a class="card hover series-card" href="${href}">${art}<span><strong>${esc(name)}</strong><span class="muted"><span class="dot ${on ? 'on' : 'warn'}"></span>${t.seriesFrom(items.length, prices.length ? usd(Math.min(...prices)) : '')}</span></span></a>`;
  };
  const cards = SERIES_PAGES.map((f) => card(t.prefix + f, phone(SERIES_ART[f]), landing(f)[t.lang], phones.filter(landing(f).filter)));
  cards.push(card(`${t.prefix}hardware.html`, `<span class="hw-art">${icon('cpu')}</span>`, t.cats.hardware, stock.filter((i) => !isMobile(i))));
  return `<div class="series-cards">${cards.join('')}</div>`;
}

// Footer link columns and the contact block. Links are relative to the language folder unless they start with "/".
function footerCols(t) {
  const href = (h) => (h.startsWith('/') ? h : t.prefix + h);
  const cols = t.foot.cols.map(([head, links]) => `<div class="foot-col"><h2>${head}</h2><ul>${links.map(([h, label]) => `<li><a href="${href(h)}">${esc(label || landing(h)[t.lang])}</a></li>`).join('')}</ul></div>`).join('');
  const f = t.foot;
  const contact = `<div class="foot-col foot-contact"><h2>MICA Supply LTD.</h2><ul>
<li>${icon('pin')}<span>${f.hk}<br><span class="muted">${f.hkV}</span><br><span class="muted">${f.hours}</span></span></li>
<li>${icon('building')}<span>${f.ca}<br><span class="muted">${f.caV}</span></span></li>
<li>${icon('message')}<a href="https://wa.me/17788758392">WhatsApp +1 778-875-8392</a></li>
<li>${icon('mail')}<a href="mailto:sales@micasupply.ca">sales@micasupply.ca</a></li>
${LINKEDIN ? `<li>${icon('linkedin')}<a href="${LINKEDIN}" rel="me">LinkedIn</a></li>` : ''}
</ul></div>`;
  return cols + contact;
}

function itemListLd(items, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url,
    itemListElement: items.map((i, n) => ({
      '@type': 'ListItem',
      position: n + 1,
      url: `${url}#${slug(i.name)}`,
      item: {
        '@type': 'Product',
        name: i.name,
        description: details(i),
        itemCondition: `https://schema.org/${condition(i.condition)[1]}`,
        ...(isMobile(i) ? { brand: { '@type': 'Brand', name: brand(i) } } : {}),
        // Numeric prices only; rows priced "Quote" carry no offer.
        ...(priceNum(i) ? { offers: { '@type': 'Offer', price: priceNum(i), priceCurrency: 'USD', itemCondition: `https://schema.org/${condition(i.condition)[1]}`, ...(isAvailable(i.availability) ? { availability: 'https://schema.org/InStock' } : {}), seller: { '@type': 'Organization', name: 'MICA Supply LTD.' } } } : {}),
      },
    })),
  };
}

const ORG_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'MICA Supply LTD.',
  url: SITE,
  logo: `${SITE}/images/LOGO2.png`,
  description: 'Wholesale supplier of graded, IMEI-checked used iPhones with an office in Hong Kong, where buyers can inspect lots before paying.',
  email: 'sales@micasupply.ca',
  telephone: '+1-778-875-8392',
  address: [
    { '@type': 'PostalAddress', addressLocality: 'Kwun Tong', addressRegion: 'Kowloon, Hong Kong', addressCountry: 'HK' },
    { '@type': 'PostalAddress', addressLocality: 'Vancouver', addressRegion: 'BC', addressCountry: 'CA' },
  ],
  location: {
    '@type': 'Place',
    name: 'MICA Supply Hong Kong office',
    address: { '@type': 'PostalAddress', addressLocality: 'Kwun Tong', addressRegion: 'Kowloon, Hong Kong', addressCountry: 'HK' },
    openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '12:00', closes: '19:00' },
  },
  areaServed: ['Hong Kong', 'United Arab Emirates', 'Southeast Asia', 'Europe', 'North America'],
  ...(LINKEDIN ? { sameAs: [LINKEDIN] } : {}),
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: 'sales@micasupply.ca', telephone: '+1-778-875-8392', availableLanguage: ['English', 'Chinese'] },
};

function page(lang, file, layout, stock) {
  const t = T[lang];
  const dir = lang === 'en' ? 'src/pages' : `src/pages/${lang}`;
  const src = readFileSync(`${dir}/${file}`, 'utf8');
  const [, metaJson, body] = src.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n([\s\S]*)$/);
  const meta = JSON.parse(metaJson);
  const urlPath = t.prefix + (file === 'index.html' ? '' : file);
  const canonical = SITE + urlPath;
  const ld = [];
  if (file === 'index.html' || file === 'about.html') ld.push(ORG_LD);
  const land = landing(file);
  // Google cuts longer titles and descriptions. A warning only, so the hourly stock build never stops for it.
  if (meta.title.length > 60) console.warn(`warning: ${lang}/${file} title is ${meta.title.length} characters (keep to 60)`);
  if (meta.description.length > 160) console.warn(`warning: ${lang}/${file} description is ${meta.description.length} characters (keep to 160)`);

  let n = 0;
  // Series pages show their phone beside the heading.
  const art = SERIES_ART[file] ? `<div class="page-head has-art">\n<div class="head-art" data-reveal style="--d:.1s">${phone(SERIES_ART[file], { lang, eager: true })}</div>` : null;
  const html = (art ? body.replace('<div class="page-head">', art) : body)
    .replace(/\{\{icon (\w+)\}\}/g, (_, name) => icon(name, name === 'arrow' ? 'arrow' : ''))
    .replace(/\{\{grade ([abc])\}\}/g, (_, g) => gradeArt(g))
    .replace(/\{\{inventory\}\}/g, () => inventoryPanel(stock, t))
    .replace(/\{\{lineup\}\}/g, () => lineup(lang))
    .replace(/\{\{series\}\}/g, () => seriesCards(stock, t))
    .replace(/\{\{map\}\}/g, () => worldMap())
    .replace(/\{\{trust\}\}/g, () => trustBar(t))
    .replace(/\{\{trust sell\}\}/g, () => trustBar(t, true))
    .replace(/\{\{moq\}\}/g, String(MOQ))
    .replace(/\{\{browse\}\}/g, () => browse(t, file))
    .replace(/\{\{from\}\}/g, () => {
      const prices = select(stock, ['phone', 'tablet']).filter(land.filter).map(priceNum).filter(Boolean);
      return prices.length ? usd(Math.min(...prices)) : t.onRequest;
    })
    .replace(/\{\{facts\}\}/g, () => facts(select(stock, ['phone', 'tablet']).filter(land.filter), t, land.texas))
    .replace(/\{\{crumbs\}\}/g, () => {
      const trail = [[t.home, t.prefix], [t.stock, `${t.prefix}products.html`], [land[t.lang], t.prefix + file]];
      ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, url], n) => ({ '@type': 'ListItem', position: n + 1, name, item: SITE + url })) });
      return `<nav class="crumbs" aria-label="Breadcrumb">${trail.map(([name, url], n) => (n < trail.length - 1 ? `<a href="${url}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`)).join('<span aria-hidden="true">/</span>')}</nav>`;
    })
    .replace(/\{\{stock ([^}]+)\}\}/g, (_, spec) => {
      const [cats, ...flags] = spec.trim().split(/\s+/);
      const featured = flags.includes('featured');
      const tabs = (flags.find((f) => f.startsWith('tabs=')) || '').slice(5);
      const terms = flags.includes('terms');
      const only = flags.includes('landing') ? land.filter : () => true;
      const items = select(stock, cats.split(','), featured).filter(only);
      if (!featured) ld.push(itemListLd(items, canonical));
      return stockTable(items, t, { id: ++n, tabs, terms });
    });

  // Questions on the page (details.qa) also go out as FAQPage data.
  const qas = [...html.matchAll(/<details class="qa"><summary>([\s\S]*?)<svg[\s\S]*?<div class="answer">([\s\S]*?)<\/div><\/details>/g)];
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (qas.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qas.map(([, q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) });

  const other = lang === 'en' ? 'zh' : 'en';
  const hasOther = existsSync(other === 'en' ? `src/pages/${file}` : `src/pages/${other}/${file}`);
  const href = (l) => T[l].prefix + (file === 'index.html' ? '' : file);
  const alternates = hasOther
    ? [`<link rel="alternate" hreflang="en" href="${SITE}${href('en')}">`, `<link rel="alternate" hreflang="zh-Hans" href="${SITE}${href('zh')}">`, `<link rel="alternate" hreflang="x-default" href="${SITE}${href('en')}">`].join('\n')
    : '';
  // A page with no translation (the legal pages) shows the other language as unavailable instead of jumping home.
  const langLink = (l, label) => (l === lang
    ? `<a href="${href(l)}" aria-current="true" hreflang="${l === 'zh' ? 'zh-Hans' : 'en'}">${label}</a>`
    : hasOther
      ? `<a href="${href(l)}" hreflang="${l === 'zh' ? 'zh-Hans' : 'en'}">${label}</a>`
      : `<span class="off" aria-disabled="true" title="${l === 'zh' ? '此页面仅提供英文版' : 'This page is only in Chinese'}">${label}</span>`);
  const vars = {
    lang: lang === 'zh' ? 'zh-Hans' : 'en',
    title: esc(meta.title),
    description: esc(meta.description),
    canonical,
    alternates,
    home: t.prefix,
    quote: t.prefix + 'contact.html',
    't.quote': t.quote,
    't.theme': t.theme,
    quotebar: quoteBar(t),
    nav: t.nav.map(([h, label]) => `<a href="${t.prefix}${h}"${h === file ? ' aria-current="page"' : ''}>${label}</a>`).join(''),
    footer: t.footer.map(([h, label]) => `<a href="${h}">${label}</a>`).join(''),
    footcols: footerCols(t),
    // Link previews: home and stock show the lineup, series pages their phone (images/og, made by scripts/og.mjs).
    ogimage: `${SITE}/images/${['index.html', 'products.html', 'bulk-used-iphones.html', 'used-iphone-supplier-hong-kong.html', 'used-iphone-wholesale-dubai.html', 'used-iphone-wholesale-africa.html', 'used-iphone-wholesale-nigeria.html', 'used-iphone-wholesale-kenya.html', 'used-iphone-wholesale-usa-canada.html', 'used-iphone-wholesale-latin-america.html'].includes(file) ? `og/home-${lang}.jpg` : SERIES_ART[file] ? `og/${file.replace('used-', '').replace('-wholesale.html', '')}-${lang}.jpg` : 'og.png'}`,
    't.qr': t.foot.qr,
    langswitch: langLink('en', 'EN') + langLink('zh', '中文'),
    ld: ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n'),
    content: html.trim(),
  };
  const out = layout.replace(/\{\{([\w.]+)\}\}/g, (_, k) => vars[k] ?? '');
  const outFile = lang === 'en' ? file : `${lang}/${file}`;
  writeFileSync(outFile, out);
  return { urlPath, alt: hasOther ? { en: SITE + href('en'), zh: SITE + href('zh') } : null };
}

// ---------- main ----------

if (process.argv.includes('--fetch')) await fetchStock();

const stock = JSON.parse(readFileSync('data/stock.json', 'utf8'));
// A row with units ready is in stock, so "On request" (or blank) becomes "Available".
stock.forEach((i) => { if (parseInt(quantity(i), 10) > 0 && /^(on request)?$/i.test(i.availability || '')) i.availability = 'Available'; });
const layout = readFileSync('src/layout.html', 'utf8');
mkdirSync('zh', { recursive: true });
const list = (d) => readdirSync(d).filter((f) => f.endsWith('.html')).sort();
const pages = [
  ...list('src/pages').map((f) => page('en', f, layout, stock)),
  ...list('src/pages/zh').map((f) => page('zh', f, layout, stock)),
];

// Each URL lists its English and Chinese versions (hreflang) so Google shows the right language to each buyer.
const sitemapUrl = (p) => {
  const alt = p.alt
    ? ['en', 'zh-Hans', 'x-default'].map((h) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${h === 'zh-Hans' ? p.alt.zh : p.alt.en}"/>`).join('')
    : '';
  return `  <url>\n    <loc>${SITE}${p.urlPath}</loc>${alt}\n  </url>`;
};
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map(sitemapUrl).join('\n')}
</urlset>
`);

writeFileSync('stock.json', JSON.stringify(stock.map((i) => ({
  name: i.name,
  category: category(i),
  condition: condition(i.condition)[0],
  details: details(i),
  availability: i.availability || 'On request',
  ...(quantity(i) ? { quantity: quantity(i) } : {}),
  url: `${SITE}/${isMobile(i) ? 'products.html' : 'hardware.html'}#${slug(i.name)}`,
})), null, 2) + '\n');

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
writeFileSync('stock.csv', '\ufeff' + [['Model', 'Category', 'Condition', 'Details', 'Availability', 'Ref. price (USD)', 'MOQ', 'Quantity'],
  ...stock.map((i) => [i.name, category(i), condition(i.condition)[0], details(i), i.availability || 'On request', i.price || '', MOQ, quantity(i)])]
  .map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n');

console.log(`built ${pages.length} pages`);
