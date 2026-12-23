import { el, icon, logoMark } from '../ui.js';
import { t } from '../i18n.js';
import { homeView } from './home.js';
import { settingsView } from './settings.js';

function navLink(href, iconName, label, active) {
  return el('a', { class: 'nav-link', href, 'aria-current': active ? 'page' : null }, icon(iconName), el('span', {}, label));
}

export function shell(app, route) {
  return el('div', { class: 'shell' },
    el('nav', { class: 'nav', 'aria-label': t('nav.main') },
      el('div', { class: 'nav-brand' }, logoMark(30), el('span', { class: 'nav-name', dir: 'ltr' }, 'MINDMAP')),
      navLink('#/', 'home', t('nav.home'), route === 'home'),
      navLink('#/settings', 'settings', t('nav.settings'), route === 'settings')),
    el('main', { class: 'main', id: 'main', tabindex: '-1' },
      route === 'settings' ? settingsView(app) : homeView(app)),
  );
}
