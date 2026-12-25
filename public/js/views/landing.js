import { el, svg, logoMark } from '../ui.js';
import { t, getLanguage } from '../i18n.js';
import { segmented } from './controls.js';
import { LANGUAGE_OPTIONS } from './login.js';

const TEXT = {
  fa: { badge: 'مغز دیجیتال شخصی تو', title: 'ذهنت را روی نقشه بیاور', sub: 'Connect Your Thoughts', lead: 'یادداشت‌ها، ایده‌ها و برنامه‌هایت در یک شبکه به‌هم‌پیوسته.', chip: 'بدون ثبت‌نام امتحان کن', cta: 'شروع کن', eyebrow: 'یک نگاه به مسیر', heading: 'با MINDMAP چه می‌کنی؟', soon: 'به‌زودی', ready: 'فعال', join: 'فضای خودت را بساز', prev: 'قبلی', next: 'بعدی',
    slides: [['دفتر دیجیتال', 'متن، تصویر، لینک، جدول و چک‌لیست را یک‌جا نگه دار.'], ['نقشه ذهنی شبکه‌ای', 'هر ایده را به چند موضوع وصل کن و ارتباط‌ها را ببین.'], ['دستیار هوشمند', 'خلاصه، تحلیل و ایده تازه از دل نوشته‌های خودت.'], ['برنامه و یادآوری', 'کارها و هدف‌هایت را با موعد مشخص دنبال کن.'], ['فضای کاملاً شخصی', 'حساب جدا، مدیریت دستگاه‌ها و حالت مهمان بدون ذخیره.']] },
  en: { badge: 'Your personal digital brain', title: 'Put your mind on the map', sub: 'Connect Your Thoughts', lead: 'Notes, ideas and plans in one connected network.', chip: 'Try it without an account', cta: 'Get started', eyebrow: 'A look ahead', heading: 'What can MINDMAP do?', soon: 'Coming soon', ready: 'Available', join: 'Create your space', prev: 'Previous', next: 'Next',
    slides: [['Digital notebook', 'Keep text, images, links, tables and checklists together.'], ['Network mind map', 'Link each idea to many topics and see how they relate.'], ['Smart assistant', 'Summaries, analysis and new ideas from your own notes.'], ['Plans and reminders', 'Follow tasks and goals with clear due dates.'], ['A private space', 'Separate accounts, device control and a no-save guest mode.']] },
};

const s = (tag, cls, attrs = {}) => svg(tag, { class: cls, ...attrs });
const line = (d) => s('path', 'a-line', { d });
const dot = (cx, cy, r, cls = 'a-dot') => s('circle', cls, { cx, cy, r });
const box = (x, y, width, height, cls = 'a-card') => s('rect', cls, { x, y, width, height, rx: 10 });

/** Original mascot "Nodi": a floating idea node with three connected antennae. */
function nodi(x, y, k = 1) {
  return svg('g', { transform: `translate(${x} ${y}) scale(${k})` },
    svg('g', { class: 'float' },
      line('M0 -34 L-34 -62 M0 -40 L4 -76 M0 -34 L36 -58'),
      dot(-34, -62, 8, 'a-hot'), dot(4, -76, 6), dot(36, -58, 9, 'a-hot'),
      dot(0, 0, 46, 'a-body'), dot(-16, -18, 11, 'a-shine'),
      s('path', 'a-face', { d: 'M-22 -2 q7 -10 14 0 M8 -2 q7 -10 14 0 M-10 16 q10 10 20 0' })));
}

const ART = [
  () => [box(58, 34, 130, 108), box(112, 52, 130, 100, 'a-card a-front'), line('M128 76h96M128 96h74M148 122h64'), dot(134, 122, 7, 'a-hot')],
  () => [line('M150 85L70 45M150 85L236 40M150 85L84 138M150 85L226 130M70 45L236 40M226 130L236 40'), dot(150, 85, 24, 'a-body'), dot(70, 45, 14, 'a-hot'), dot(236, 40, 18), dot(84, 138, 17), dot(226, 130, 13, 'a-hot')],
  () => [nodi(100, 112, 0.85), box(166, 34, 104, 40), line('M180 54h72'), box(184, 90, 96, 48, 'a-card a-front'), line('M198 106h66M198 122h40')],
  () => [box(66, 30, 170, 122), line('M66 62h170M108 18v24M194 18v24'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => dot(92 + (i % 4) * 40, 90 + Math.floor(i / 4) * 34, 9, i === 5 ? 'a-hot' : 'a-dot'))],
  () => [s('path', 'a-body', { d: 'M150 22l66 24v42c0 38-28 60-66 72-38-12-66-34-66-72V46z' }), box(126, 82, 48, 40, 'a-card a-front'), line('M136 82V70a14 14 0 0 1 28 0v12'), dot(150, 101, 6, 'a-hot')],
];
const art = (i) => svg('svg', { viewBox: '0 0 300 170', class: 'art', 'aria-hidden': 'true' }, ...ART[i]());

const toView = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function carousel(x) {
  let index = 0;
  const slides = x.slides.map(([title, text], i) => el('article', { class: 'slide' },
    art(i),
    el('span', { class: 'tag' }, i === 4 ? x.ready : x.soon),
    el('h3', {}, title), el('p', {}, text)));
  const go = (step) => {
    index = (index + step + slides.length) % slides.length;
    slides[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };
  const track = el('div', { class: 'track' }, ...slides);
  const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) index = slides.indexOf(e.target);
    e.target.classList.toggle('on', e.isIntersecting);
  }), { root: track, threshold: 0.6 });
  slides.forEach((slide) => watcher.observe(slide));
  const arrow = (label, step, char) => el('button', { type: 'button', class: 'arrow', 'aria-label': label, onclick: () => go(step) }, char);
  const rtl = getLanguage() === 'fa';
  return el('div', {}, track, el('div', { class: 'arrows' }, arrow(x.prev, -1, rtl ? '→' : '←'), arrow(x.next, 1, rtl ? '←' : '→')));
}

export function loginView(app) {
  const { prefs, noticeKey } = app.state;
  const x = TEXT[prefs.language] ?? TEXT.en;
  if (noticeKey) setTimeout(() => toView('join'), 0);
  return el('main', { class: 'landing' },
    el('header', { class: 'lp-head' },
      el('div', { class: 'brand', dir: 'ltr' }, logoMark(32), el('span', { class: 'wordmark' }, 'MINDMAP')),
      segmented('Language / زبان', LANGUAGE_OPTIONS, prefs.language, (language) => app.actions.setPrefs({ language }))),
    el('section', { class: 'hero' },
      el('span', { class: 'pill' }, x.badge),
      el('h1', {}, x.title),
      el('p', { class: 'sub', dir: 'ltr' }, x.sub),
      el('p', { class: 'muted' }, x.lead),
      el('div', { class: 'stage' },
        svg('svg', { viewBox: '0 0 320 260', class: 'art', 'aria-hidden': 'true' },
          line('M160 160L44 70M160 160L278 92M160 160L60 212M160 160L268 214'),
          dot(44, 70, 13, 'a-hot'), dot(278, 92, 17), dot(60, 212, 15), dot(268, 214, 11, 'a-hot'),
          nodi(160, 160, 1.3)),
        el('span', { class: 'chip' }, x.chip)),
      el('button', { type: 'button', class: 'cta', onclick: () => toView('join') }, el('span', {}, x.cta), el('b', {}, '↓'))),
    el('section', { class: 'show' },
      el('p', { class: 'eyebrow' }, x.eyebrow), el('h2', {}, x.heading), carousel(x)),
    el('section', { class: 'join', id: 'join' },
      el('div', { class: 'login-card' },
        el('h2', {}, x.join),
        noticeKey ? el('p', { class: 'form-error', role: 'alert' }, t(noticeKey)) : null,
        el('a', { class: 'btn btn-primary btn-block', href: '/auth/google/start' }, t('login.google')),
        el('button', { class: 'btn btn-secondary btn-block', type: 'button', onclick: app.actions.enterGuest }, t('login.guest')),
        el('p', { class: 'note' }, t('login.guestNote')))));
}
