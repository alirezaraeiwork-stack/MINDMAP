import { el } from '../ui.js';

/** Row of buttons where exactly one is selected. */
export function segmented(label, options, value, onChange) {
  return el('div', { class: 'seg', role: 'group', 'aria-label': label },
    options.map((o) => el('button', {
      type: 'button', class: 'seg-btn', lang: o.lang, 'aria-pressed': String(o.value === value),
      onclick: () => onChange(o.value),
    }, o.label)));
}

export function avatar(user) {
  const initial = Array.from(user.name || user.email || '?')[0].toUpperCase();
  const fallback = () => el('span', { class: 'avatar avatar-fallback', 'aria-hidden': 'true' }, initial);
  if (!user.picture) return fallback();
  const img = el('img', {
    class: 'avatar', src: user.picture, alt: '', width: 48, height: 48, referrerpolicy: 'no-referrer',
  });
  img.addEventListener('error', () => img.replaceWith(fallback()));
  return img;
}
