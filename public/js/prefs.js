// Display preferences: single source of truth for the browser AND the Worker.
export const THEMES = Object.freeze(['system', 'light', 'dark']);
export const LANGUAGES = Object.freeze(['fa', 'en']);
export const DEFAULT_ACCENT = '#3d5afe';
export const ACCENT_PRESETS = Object.freeze([
  '#3d5afe', '#0e8f8a', '#2f9e44', '#e8a317', '#e5484d', '#d6336c', '#7c4dff', '#4b5563',
]);

const HEX = /^#[0-9a-fA-F]{6}$/;

export function isValidAccent(value) {
  return typeof value === 'string' && HEX.test(value);
}

/** Returns a clean {theme, language, accent} object, or null if anything is invalid. */
export function parsePrefs(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { theme, language, accent } = input;
  if (!THEMES.includes(theme) || !LANGUAGES.includes(language) || !isValidAccent(accent)) return null;
  return { theme, language, accent: accent.toLowerCase() };
}

export function defaultPrefs(browserLanguage = '') {
  const language = String(browserLanguage).toLowerCase().startsWith('fa') ? 'fa' : 'en';
  return { theme: 'system', language, accent: DEFAULT_ACCENT };
}
