// Tiny DOM helpers. Text is always added as text nodes (never innerHTML), so names and
// emails coming from Google can never inject markup.
const SVG_NS = 'http://www.w3.org/2000/svg';

function applyAttrs(node, attrs) {
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'class') node.setAttribute('class', value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
}

function appendChildren(node, children) {
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(typeof child === 'object' ? child : document.createTextNode(String(child)));
  }
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  applyAttrs(node, attrs);
  appendChildren(node, children);
  return node;
}

export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  applyAttrs(node, attrs);
  appendChildren(node, children);
  return node;
}

const ICONS = {
  home: ['M4 11.5 12 4l8 7.5', 'M6 10v9a1 1 0 0 0 1 1h3.5v-5h3V20H17a1 1 0 0 0 1-1v-9'],
  settings: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9'],
  settingsKnobs: [['circle', 15, 7, 2], ['circle', 9, 17, 2]],
};

export function icon(name) {
  const root = svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, class: 'icon', 'aria-hidden': 'true' });
  for (const d of ICONS[name] ?? []) root.append(svg('path', { d }));
  if (name === 'settings') {
    for (const [, cx, cy, r] of ICONS.settingsKnobs) root.append(svg('circle', { cx, cy, r }));
  }
  return root;
}

export function logoMark(size = 48) {
  return svg('svg', { viewBox: '0 0 48 48', width: size, height: size, class: 'logo', 'aria-hidden': 'true' },
    svg('path', { class: 'logo-link', d: 'M8 12 Q24 2 40 12' }),
    svg('path', { class: 'logo-line', d: 'M8 38 L8 12 L24 28 L40 12 L40 38' }),
    ...[[8, 12], [40, 12], [8, 38], [40, 38]].map(([cx, cy]) => svg('circle', { class: 'logo-node', cx, cy, r: 4 })),
    svg('circle', { class: 'logo-core', cx: 24, cy: 28, r: 5.5 }),
  );
}
