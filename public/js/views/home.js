import { el } from '../ui.js';
import { t } from '../i18n.js';
import { avatar } from './controls.js';

export function homeView(app) {
  const { user, guest } = app.state;
  const firstName = user ? user.name.split(' ')[0] : '';
  return el('section', { class: 'page' },
    el('header', { class: 'page-head' },
      user ? avatar(user) : null,
      el('h1', {}, user ? t('home.greeting', { name: firstName }) : t('home.guestGreeting'))),
    guest ? el('div', { class: 'banner', role: 'note' },
      el('p', {}, t('home.guestBanner')),
      el('a', { class: 'btn btn-primary', href: '/auth/google/start' }, t('settings.guestSignIn'))) : null,
    el('p', { class: 'lead' }, t('home.ready')),
    user ? el('div', { class: 'card' },
      el('h2', {}, t('home.account')),
      el('p', { class: 'strong' }, user.name),
      el('p', { class: 'muted', dir: 'ltr' }, user.email)) : null,
  );
}
