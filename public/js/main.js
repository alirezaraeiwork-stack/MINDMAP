import { api } from './api.js';
import { defaultPrefs, parsePrefs } from './prefs.js';
import { loadDevicePrefs, saveDevicePrefs, applyPrefs } from './theme.js';
import { setLanguage, t } from './i18n.js';
import { el } from './ui.js';
import { loginView } from './views/landing.js';
import { shell } from './views/shell.js';

const GUEST_KEY = 'mm_guest'; // sessionStorage: cleared by the browser when the tab/app session ends
const AUTH_ERRORS = ['cancelled', 'google', 'state', 'not_configured'];

const state = {
  prefs: loadDevicePrefs() ?? defaultPrefs(navigator.language),
  user: null,
  guest: false,
  noticeKey: null,
};

const route = () => (location.hash === '#/settings' ? 'settings' : 'home');

function render() {
  setLanguage(state.prefs.language);
  applyPrefs(state.prefs);
  document.getElementById('app').replaceChildren(
    state.user || state.guest ? shell(app, route()) : loginView(app),
  );
}

let toastTimer;
function notify(message) {
  document.querySelector('.toast')?.remove();
  const toast = el('div', { class: 'toast', role: 'status' }, message);
  document.body.append(toast);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.remove(), 4000);
}

async function persistPrefs(prefs) {
  if (!state.user) return; // guests: preferences stay on this device only
  try {
    await api.saveSettings(prefs);
  } catch {
    notify(t('errors.saveSettings'));
  }
}

const actions = {
  enterGuest() {
    try { sessionStorage.setItem(GUEST_KEY, '1'); } catch { /* guest still works in memory */ }
    state.guest = true;
    state.noticeKey = null;
    if (location.hash !== '#/') location.hash = '#/';
    render();
  },
  exitGuest() {
    try { sessionStorage.removeItem(GUEST_KEY); } catch { /* nothing to clear */ }
    state.guest = false;
    render();
  },
  async signOut() {
    try {
      await api.logout();
    } catch {
      notify(t('errors.network'));
      return;
    }
    state.user = null;
    if (location.hash !== '#/') location.hash = '#/';
    render();
  },
  setPrefs(patch) {
    const next = parsePrefs({ ...state.prefs, ...patch });
    if (!next) return;
    state.prefs = next;
    saveDevicePrefs(next);
    render();
    persistPrefs(next);
  },
  previewAccent(accent) {
    applyPrefs({ ...state.prefs, accent }); // live preview while the colour picker is open
  },
  notify,
};

const app = { state, actions };

async function init() {
  const authError = new URLSearchParams(location.search).get('auth_error');
  if (authError) {
    state.noticeKey = `login.error.${AUTH_ERRORS.includes(authError) ? authError : 'google'}`;
    history.replaceState(null, '', location.pathname + location.hash);
  }

  try {
    const me = await api.me();
    if (me.user) {
      state.user = me.user;
      try { sessionStorage.removeItem(GUEST_KEY); } catch { /* ignore */ }
      const saved = parsePrefs(me.settings);
      if (saved) {
        state.prefs = saved; // account settings win, so every device looks the same
        saveDevicePrefs(saved);
      } else {
        persistPrefs(state.prefs); // first sign-in: keep what the person already chose
      }
    }
  } catch {
    state.noticeKey = 'errors.network';
  }

  try { state.guest = !state.user && sessionStorage.getItem(GUEST_KEY) === '1'; } catch { state.guest = false; }

  render();
  window.addEventListener('hashchange', () => {
    render();
    document.getElementById('main')?.focus();
  });
}

init();
