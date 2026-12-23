import { el, logoMark } from '../ui.js';
import { t } from '../i18n.js';
import { segmented } from './controls.js';

export const LANGUAGE_OPTIONS = [
  { value: 'fa', label: 'فارسی', lang: 'fa' },
  { value: 'en', label: 'English', lang: 'en' },
];

export function loginView(app) {
  const { prefs, noticeKey } = app.state;
  return el('main', { class: 'login' },
    el('div', { class: 'login-lang' },
      segmented('Language / زبان', LANGUAGE_OPTIONS, prefs.language, (language) => app.actions.setPrefs({ language }))),
    el('div', { class: 'login-card' },
      logoMark(88),
      el('h1', { class: 'wordmark', dir: 'ltr' }, 'MINDMAP'),
      el('p', { class: 'tagline' }, t('app.tagline')),
      noticeKey ? el('p', { class: 'form-error', role: 'alert' }, t(noticeKey)) : null,
      el('a', { class: 'btn btn-primary btn-block', href: '/auth/google/start' }, t('login.google')),
      el('button', { class: 'btn btn-secondary btn-block', type: 'button', onclick: app.actions.enterGuest }, t('login.guest')),
      el('p', { class: 'note' }, t('login.guestNote')),
    ),
  );
}
