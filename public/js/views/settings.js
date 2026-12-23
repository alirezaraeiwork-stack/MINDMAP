import { el } from '../ui.js';
import { t, formatDateTime, getLanguage } from '../i18n.js';
import { api } from '../api.js';
import { ACCENT_PRESETS, THEMES } from '../prefs.js';
import { segmented } from './controls.js';
import { LANGUAGE_OPTIONS } from './login.js';

function accentSwatches(app) {
  const { accent } = app.state.prefs;
  const buttons = ACCENT_PRESETS.map((color) => {
    const b = el('button', {
      type: 'button', class: 'swatch', 'aria-label': color, 'aria-pressed': String(color === accent),
      onclick: () => app.actions.setPrefs({ accent: color }),
    });
    b.style.backgroundColor = color; // CSSOM (not an inline attribute), allowed by the CSP
    return b;
  });
  const picker = el('label', { class: 'swatch swatch-custom' },
    el('input', {
      type: 'color', value: accent, 'aria-label': t('settings.accentCustom'),
      oninput: (e) => app.actions.previewAccent(e.target.value),
      onchange: (e) => app.actions.setPrefs({ accent: e.target.value }),
    }));
  return el('div', { class: 'swatches' }, ...buttons, picker);
}

function deviceRow(session, onRevoke) {
  return el('li', { class: 'device' },
    el('div', { class: 'device-info' },
      el('p', { class: 'strong' },
        el('bdi', {}, session.device || t('settings.unknownDevice')),
        session.current ? el('span', { class: 'badge' }, t('settings.thisDevice')) : null),
      el('p', { class: 'muted' }, t('settings.lastActive', { date: formatDateTime(session.lastSeenAt, getLanguage()) }))),
    session.current ? null : el('button', {
      type: 'button', class: 'btn btn-secondary btn-small', onclick: () => onRevoke(session.id),
    }, t('settings.revoke')));
}

function deviceSection(app) {
  const list = el('ul', { class: 'device-list' });
  const load = async () => {
    try {
      const { sessions } = await api.listSessions();
      list.replaceChildren(...sessions.map((s) => deviceRow(s, revoke)));
    } catch {
      list.replaceChildren(el('li', { class: 'muted' }, t('errors.generic')));
    }
  };
  const revoke = async (id) => {
    try {
      await api.revokeSession(id);
      await load();
    } catch {
      app.actions.notify(t('errors.generic'));
    }
  };
  load();
  return el('div', { class: 'field' }, el('h2', { class: 'field-label' }, t('settings.devices')), list);
}

export function settingsView(app) {
  const { prefs, user } = app.state;
  const themeOptions = THEMES.map((value) => ({ value, label: t(`theme.${value}`) }));

  return el('section', { class: 'page' },
    el('h1', {}, t('settings.title')),
    el('div', { class: 'card' },
      el('h2', {}, t('settings.appearance')),
      el('div', { class: 'field' },
        el('p', { class: 'field-label' }, t('settings.theme')),
        segmented(t('settings.theme'), themeOptions, prefs.theme, (theme) => app.actions.setPrefs({ theme }))),
      el('div', { class: 'field' },
        el('p', { class: 'field-label' }, t('settings.accent')),
        accentSwatches(app)),
      el('div', { class: 'field' },
        el('p', { class: 'field-label' }, t('settings.language')),
        segmented(t('settings.language'), LANGUAGE_OPTIONS, prefs.language, (language) => app.actions.setPrefs({ language })))),
    el('div', { class: 'card' },
      el('h2', {}, t('settings.account')),
      user ? deviceSection(app) : el('p', { class: 'muted' }, t('settings.guestNote')),
      el('div', { class: 'actions' },
        user
          ? el('button', { type: 'button', class: 'btn btn-danger', onclick: app.actions.signOut }, t('settings.signOut'))
          : [
              el('a', { class: 'btn btn-primary', href: '/auth/google/start' }, t('settings.guestSignIn')),
              el('button', { type: 'button', class: 'btn btn-secondary', onclick: app.actions.exitGuest }, t('settings.exitGuest')),
            ])),
  );
}
