// Drawn phone renders (inline SVG): our own artwork in place of Apple's product photos, which we are not licensed to use.
// Generic backs with each series' camera layout and colour. No Apple logo, no Apple imagery.
// phone(model, opts) -> one phone; lineup() -> the overlapping row on the home page.

// Back colour [body light, body dark, frame] and camera layout per drawn model.
export const MODELS = {
  '17pro-orange': { cam: 'plateau', c: ['#f08a45', '#c9541c', '#d8743a'] },
  '17pro-blue': { cam: 'plateau', c: ['#4c5f85', '#28344f', '#3a4866'] },
  air: { cam: 'bar', c: ['#e4edf5', '#b9cad9', '#c9d6e2'] },
  '16-teal': { cam: 'pill', c: ['#a9d3cc', '#6fa79e', '#8cbfb7'] },
  '16pro-desert': { cam: 'pro', c: ['#dcc6ae', '#a88d73', '#bba085'] },
  '15-pink': { cam: 'diag', c: ['#f3d9dc', '#d9aeb4', '#e3c1c5'] },
  '15pro-natural': { cam: 'pro', c: ['#cfcbc3', '#99948b', '#b2ada4'] },
  '14-purple': { cam: 'diag', c: ['#d9d1e6', '#a99cc0', '#bfb4d2'] },
  '13-midnight': { cam: 'diag', c: ['#3a3f4a', '#1c1f26', '#2c3038'] },
};

let n = 0;
const W = 200, H = 412;

function lens(x, y, r, id) {
  return `<circle cx="${x}" cy="${y}" r="${r + 3.5}" fill="url(#${id}ring)"/>`
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}glass)"/>`
    + `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#05070c" stroke="#2a3550" stroke-width="1.2"/>`
    + `<ellipse cx="${x - r * 0.35}" cy="${y - r * 0.4}" rx="${r * 0.28}" ry="${r * 0.16}" fill="#fff" opacity=".35" transform="rotate(-35 ${x - r * 0.35} ${y - r * 0.4})"/>`;
}
const flash = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#f4efe2" stroke="#0003" stroke-width="1"/>`;
const mic = (x, y) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#0006"/>`;

function camera(kind, id) {
  const bump = (x, y, w, h, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${id}bump)" stroke="#fff6" stroke-width="1"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="#0002" stroke-width="2" transform="translate(0 1.5)"/>`;
  switch (kind) {
    case 'pro': return bump(14, 14, 88, 90, 26) + lens(39, 39, 15, id) + lens(39, 79, 15, id) + lens(76, 59, 15, id) + flash(78, 26) + `<circle cx="78" cy="92" r="5" fill="#1a1d24"/>` + mic(58, 59);
    case 'diag': return bump(14, 14, 78, 80, 24) + lens(37, 37, 14, id) + lens(68, 69, 14, id) + flash(70, 31) + mic(37, 70);
    case 'pill': return bump(16, 16, 46, 92, 23) + lens(39, 39, 14, id) + lens(39, 85, 14, id) + flash(76, 36) + mic(76, 54);
    case 'plateau': return `<rect x="6" y="10" width="${W - 12}" height="100" rx="30" fill="url(#${id}bump)" stroke="#fff5" stroke-width="1"/>`
      + lens(40, 38, 15, id) + lens(40, 80, 15, id) + lens(77, 59, 15, id) + flash(152, 40) + `<circle cx="152" cy="78" r="5" fill="#1a1d24"/>` + mic(176, 59);
    case 'bar': return `<rect x="6" y="12" width="${W - 12}" height="62" rx="31" fill="url(#${id}bump)" stroke="#fff6" stroke-width="1"/>`
      + lens(40, 43, 15, id) + flash(120, 43) + mic(146, 43);
    default: return '';
  }
}

// One phone back. `scale` sets the drawn width in viewBox units of the parent (default 200).
export function phone(model, { label = '' } = {}) {
  const m = MODELS[model] || MODELS['16-teal'];
  const id = `ph${++n}`;
  const [light, dark, frame] = m.c;
  return `<svg class="device" viewBox="-6 -6 ${W + 12} ${H + 12}" role="img" aria-label="${label}"${label ? '' : ' aria-hidden="true"'}>
<defs>
<linearGradient id="${id}body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${mix(light, dark, .45)}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<linearGradient id="${id}frame" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(frame, '#ffffff', .5)}"/><stop offset=".08" stop-color="${frame}"/><stop offset=".92" stop-color="${mix(frame, '#000000', .25)}"/><stop offset="1" stop-color="${mix(frame, '#ffffff', .35)}"/></linearGradient>
<linearGradient id="${id}bump" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(light, '#ffffff', .25)}"/><stop offset="1" stop-color="${mix(dark, '#000000', .1)}"/></linearGradient>
<linearGradient id="${id}ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(frame, '#ffffff', .55)}"/><stop offset="1" stop-color="${mix(frame, '#000000', .45)}"/></linearGradient>
<radialGradient id="${id}glass" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#3b4a6e"/><stop offset=".55" stop-color="#121826"/><stop offset="1" stop-color="#05070c"/></radialGradient>
<linearGradient id="${id}sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".35" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" rx="36" fill="url(#${id}frame)"/>
<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="32" fill="url(#${id}body)"/>
<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="32" fill="url(#${id}sheen)"/>
${camera(m.cam, id)}
</svg>`;
}

// The home page row: back phones small, front phone large, overlapping left to right.
export function lineup(models = ['13-midnight', '15-pink', '16-teal', '16pro-desert', 'air', '17pro-blue', '17pro-orange']) {
  return `<div class="lineup" aria-hidden="true">${models.map((m, i) => `<span style="--i:${i};--edge:${MODELS[m].c[2]}">${phone(m)}<i></i></span>`).join('')}</div>`;
}

function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
