import fa from './locales/fa.js';
import en from './locales/en.js';

const dictionaries = { fa, en };
let current = 'fa';

export function setLanguage(lang) {
  current = dictionaries[lang] ? lang : 'en';
}

export function getLanguage() {
  return current;
}

/** Looks up a string; falls back to English, then to the key itself. */
export function t(key, vars) {
  const text = dictionaries[current][key] ?? dictionaries.en[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '') : text;
}

/** fa-IR gives Persian digits and the Persian calendar; en-GB is a neutral Latin format. */
export function formatDateTime(ms, lang = current) {
  try {
    return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
  } catch {
    return new Date(ms).toISOString();
  }
}
