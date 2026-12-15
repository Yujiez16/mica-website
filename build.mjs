// Builds the site: src/pages/*.html + src/layout.html + data/stock.json -> *.html in the repo root.
// Usage: node build.mjs          (use data/stock.json as is)
//        node build.mjs --fetch  (refresh data/stock.json from the Google Sheet first)
// No dependencies. Vercel serves the generated files as they are.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const SITE = 'https://www.micasupply.ca';
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTSoZI9IcCIFcmpdbm-SFEq0EuruwdyA6gow1DcYw05LCq3iv4Akps7DJ8ZSvRA0NHiYOKV8MGoFdDZ/pub?output=csv';
const NAV = [
  ['products.html', 'Stock'],
  ['hardware.html', 'Hardware'],
  ['about.html', 'About'],
  ['contact.html', 'Contact'],
];
const CONDITIONS = {
  new: ['Sealed new', 'NewCondition'],
  nib: ['Factory new', 'NewCondition'],
  '14day': ['14-day', 'UsedCondition'],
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

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (s) => s.toLowerCase().replace(/["']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const condition = (c) => CONDITIONS[(c || '').toLowerCase()] || [c || '', 'UsedCondition'];
const specValues = (s) => (s || '').split('|').map((p) => p.split(':').slice(1).join(':').trim() || p.trim()).filter(Boolean);
const isMobile = (item) => ['phone', 'tablet'].includes((item.category || '').toLowerCase());

function details(item) {
  if (isMobile(item) && item.description) return item.description;
  return specValues(item.specs).join(' · ');
}

function select(stock, spec) {
  const [cats, mode] = spec.split(' ');
  const wanted = cats.split(',');
  return stock
    .filter((i) => wanted.includes((i.category || 'other').toLowerCase()))
    .filter((i) => mode !== 'featured' || i.featured === '1')
    .sort((a, b) => (Number(a.sort) || 99) - (Number(b.sort) || 99));
}

function stockTable(items) {
  if (!items.length) return '<p class="muted">Stock changes weekly. <a href="contact.html">Ask for the current list</a>.</p>';
  const rows = items.map((i) => {
    const quote = `contact.html?pn=${encodeURIComponent(i.name)}`;
    return `<tr id="${slug(i.name)}"><td>${esc(i.name)}</td><td>${esc(condition(i.condition)[0])}</td><td>${esc(details(i))}</td><td>${esc(i.availability || 'On request')}</td><td><a href="${quote}">Quote</a></td></tr>`;
  });
  return `<div class="table"><table>
<thead><tr><th>Model</th><th>Condition</th><th>Details</th><th>Availability</th><th></th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody>
</table></div>`;
}

function itemListLd(items, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url: `${SITE}/${path}`,
    itemListElement: items.map((i, n) => ({
      '@type': 'ListItem',
      position: n + 1,
      url: `${SITE}/${path}#${slug(i.name)}`,
      item: {
        '@type': 'Product',
        name: i.name,
        description: details(i),
        itemCondition: `https://schema.org/${condition(i.condition)[1]}`,
        ...(specValues(i.specs).length && /brand/i.test(i.specs) ? { brand: { '@type': 'Brand', name: specValues(i.specs)[0] } } : {}),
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
  description: 'Wholesale supplier of graded, IMEI-checked used iPhones and other mobile devices, delivered FCA Hong Kong.',
  email: 'sales@micasupply.ca',
  telephone: '+1-778-875-8392',
  address: { '@type': 'PostalAddress', addressLocality: 'Vancouver', addressRegion: 'BC', addressCountry: 'CA' },
  areaServed: ['Hong Kong', 'United Arab Emirates', 'Southeast Asia', 'Europe', 'North America'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: 'sales@micasupply.ca', telephone: '+1-778-875-8392', availableLanguage: ['English', 'Chinese'] },
};

function page(file, layout, stock) {
  const src = readFileSync(`src/pages/${file}`, 'utf8');
  const [, metaJson, body] = src.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n([\s\S]*)$/);
  const meta = JSON.parse(metaJson);
  const path = file === 'index.html' ? '' : file;
  const ld = [];
  if (file === 'index.html' || file === 'about.html') ld.push(ORG_LD);

  const html = body.replace(/\{\{stock ([^}]+)\}\}/g, (_, spec) => {
    const items = select(stock, spec.trim());
    if (!spec.includes('featured')) ld.push(itemListLd(items, path));
    return stockTable(items);
  });

  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === file ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const vars = {
    title: esc(meta.title),
    description: esc(meta.description),
    canonical: `${SITE}/${path}`,
    nav,
    ld: ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n'),
    content: html.trim(),
  };
  const out = layout.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
  writeFileSync(file, out);
  return { path, noindex: meta.noindex };
}

// ---------- main ----------

if (process.argv.includes('--fetch')) await fetchStock();

const stock = JSON.parse(readFileSync('data/stock.json', 'utf8'));
const layout = readFileSync('src/layout.html', 'utf8');
const pages = readdirSync('src/pages').filter((f) => f.endsWith('.html')).sort().map((f) => page(f, layout, stock));

writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE}/${p.path}</loc></url>`).join('\n')}
</urlset>
`);

writeFileSync('stock.json', JSON.stringify(stock.map((i) => ({
  name: i.name,
  category: i.category,
  condition: condition(i.condition)[0],
  details: details(i),
  availability: i.availability || 'On request',
  url: `${SITE}/${isMobile(i) ? 'products.html' : 'hardware.html'}#${slug(i.name)}`,
})), null, 2) + '\n');

console.log(`built ${pages.length} pages`);
