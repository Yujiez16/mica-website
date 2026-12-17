// Phone images for the home page: AI-generated studio shots made for MICA (not Apple's own artwork),
// cut out to transparent WebP in images/phones. phone(model) -> one <img>; lineup() -> the hero row.

export const MODELS = {
  '17promax-orange': { alt: 'iPhone 17 Pro Max, Cosmic Orange', w: 311 },
  '16pro-desert': { alt: 'iPhone 16 Pro, Desert Titanium', w: 315 },
  '15-pink': { alt: 'iPhone 15, Pink', w: 313 },
  '14-purple': { alt: 'iPhone 14, Purple', w: 309 },
  '13-midnight': { alt: 'iPhone 13, Midnight', w: 321 },
};

export function phone(model, { alt = '', eager = false } = {}) {
  const m = MODELS[model];
  return `<img class="device" src="/images/phones/${model}.webp" width="${m.w}" height="640" alt="${alt}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
}

// Oldest at the back, newest in front.
export function lineup(models = ['13-midnight', '14-purple', '15-pink', '16pro-desert', '17promax-orange']) {
  return `<div class="lineup" role="img" aria-label="${models.map((m) => MODELS[m].alt).join(', ')}">${models.map((m, i) => `<span style="--i:${i}">${phone(m, { eager: true })}</span>`).join('')}</div>`;
}
