import { parsePrefs } from './prefs.js';

const STORAGE_KEY = 'mm_prefs';

// Only display preferences (theme, language, colour) are remembered on the device.
// No notes, no guest content, nothing else is ever written to storage.
export function loadDevicePrefs() {
  try {
    return parsePrefs(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return null;
  }
}

export function saveDevicePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* private mode or full storage: preferences simply won't persist */
  }
}

function channel(v) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const DARK_INK = '#101426';

/** Text colour that stays readable on top of the chosen accent colour. */
export function inkFor(accent) {
  return contrastRatio(accent, '#ffffff') >= contrastRatio(accent, DARK_INK) ? '#ffffff' : DARK_INK;
}

export function applyPrefs(prefs, doc = document) {
  const root = doc.documentElement;
  root.lang = prefs.language;
  root.dir = prefs.language === 'fa' ? 'rtl' : 'ltr';
  root.dataset.theme = prefs.theme;
  root.style.setProperty('--accent', prefs.accent);
  root.style.setProperty('--accent-ink', inkFor(prefs.accent));
}
