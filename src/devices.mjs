// Phone images for the home page: AI-generated studio shots made for MICA (not Apple's own artwork),
// cut out to transparent WebP in images/phones. phone(model) -> one <img>; lineup() -> the hero row.

export const MODELS = {
  '17promax-orange': { alt: { en: 'iPhone 17 Pro Max, Cosmic Orange', zh: 'iPhone 17 Pro Max，星宇橙色' }, w: 311 },
  '16pro-desert': { alt: { en: 'iPhone 16 Pro, Desert Titanium', zh: 'iPhone 16 Pro，沙漠色钛金属' }, w: 315 },
  '15-pink': { alt: { en: 'iPhone 15, Pink', zh: 'iPhone 15，粉色' }, w: 313 },
  '14-purple': { alt: { en: 'iPhone 14, Purple', zh: 'iPhone 14，紫色' }, w: 309 },
  '13-midnight': { alt: { en: 'iPhone 13, Midnight', zh: 'iPhone 13，午夜色' }, w: 321 },
};

// Pass `lang` where the image is content of its own. Without it alt stays empty on purpose: in stock rows
// and series cards the model name is right beside the image, and alt text would be read out twice.
export function phone(model, { lang, eager = false } = {}) {
  const m = MODELS[model];
  return `<img class="device" src="/images/phones/${model}.webp" width="${m.w}" height="640" alt="${lang ? m.alt[lang] : ''}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
}

// Oldest at the back, newest in front.
export function lineup(lang, models = ['13-midnight', '14-purple', '15-pink', '16pro-desert', '17promax-orange']) {
  return `<div class="lineup">${models.map((m, i) => `<span style="--i:${i}">${phone(m, { lang, eager: true })}</span>`).join('')}</div>`;
}
