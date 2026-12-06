// Chips of the editor: mentions (@member, @everyone, @here), times shown in each reader's time
// zone (@time) and game names (@game). In the editor they are "atoms": one character for the
// selection offsets, never split, unwrapped or merged by formatting (like custom emoticons).
//
//   <span class="mention" data-mention="user" data-user-id="2">@Leon</span>
//   <span class="mention" data-mention="everyone">@everyone</span>
//   <span class="timestamp" data-time="1765290600" data-format="R">…</span>
//   <span class="game-mention">🎮 Resident Evil 4</span>
//
// Inside the editor they also carry `data-atom` and `contenteditable="false"` (not saved).

export const ATOM_ATTRIBUTE = 'data-atom';
export const TIME_FORMATS = {
  t: 'Short time (14:30)',
  d: 'Short date (2026. 12. 09.)',
  f: 'Date and time',
  R: 'Relative (in 2 hours)',
};

export const isAtom = (node) => node?.nodeType === Node.ELEMENT_NODE && node.hasAttribute(ATOM_ATTRIBUTE);

// The atom `node` is in (or is), within `root`
export function atomOf(node, root) {
  for (let current = node; current && current !== root; current = current.parentNode) {
    if (isAtom(current)) return current;
  }
  return null;
}

function chip(className, attributes, text) {
  const span = document.createElement('span');
  span.className = className;
  Object.entries(attributes).forEach(([name, value]) => span.setAttribute(name, value));
  span.setAttribute(ATOM_ATTRIBUTE, '');
  span.setAttribute('contenteditable', 'false');
  span.textContent = text;
  return span;
}

export function mentionAtom(kind, user = null) {
  if (kind === 'user') return chip('mention', { 'data-mention': 'user', 'data-user-id': String(user.id) }, `@${user.name}`);
  return chip('mention', { 'data-mention': kind }, `@${kind}`);
}

export function timestampAtom(seconds, format) {
  return chip('timestamp', { 'data-time': String(seconds), 'data-format': format }, formatTimestamp(seconds, format));
}

export function gameAtom(name) {
  return chip('game-mention', {}, `🎮 ${name.trim()}`);
}

const RELATIVE_UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

// A time as the reader sees it: in their own time zone and language
export function formatTimestamp(seconds, format, now = Date.now(), locale = undefined) {
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return '';
  if (format === 't') return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  if (format === 'd') return date.toLocaleDateString(locale);
  if (format === 'R') {
    const diff = seconds - Math.round(now / 1000);
    const [unit, size] = RELATIVE_UNITS.find(([, length]) => Math.abs(diff) >= length) ?? ['second', 1];
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(Math.round(diff / size), unit);
  }
  return date.toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Turns stored chips back into atoms and drops broken ones (keeping their text)
export function cleanAtoms(root) {
  root.querySelectorAll('span.mention, span.timestamp, span.game-mention').forEach((span) => {
    const valid =
      (span.classList.contains('mention') &&
        (['everyone', 'here'].includes(span.dataset.mention) ||
          (span.dataset.mention === 'user' && /^[1-9]\d*$/.test(span.dataset.userId ?? '')))) ||
      (span.classList.contains('timestamp') && /^\d{1,11}$/.test(span.dataset.time ?? '') && span.dataset.format in TIME_FORMATS) ||
      (span.classList.contains('game-mention') && span.textContent.trim() !== '');

    if (!valid) {
      span.replaceWith(document.createTextNode(span.textContent));
      return;
    }

    const kind = [...span.classList].find((name) => ['mention', 'timestamp', 'game-mention'].includes(name));
    const keep = { 'data-mention': span.dataset.mention, 'data-user-id': span.dataset.userId, 'data-time': span.dataset.time, 'data-format': span.dataset.format };
    const text = span.textContent;
    [...span.attributes].forEach((attribute) => span.removeAttribute(attribute.name));
    span.className = kind;
    Object.entries(keep).forEach(([name, value]) => value !== undefined && span.setAttribute(name, value));
    span.setAttribute(ATOM_ATTRIBUTE, '');
    span.setAttribute('contenteditable', 'false');
    span.textContent = text;
  });
}

// Editor-only attributes are not saved
export function stripAtomMarkers(html) {
  return html.replace(/ data-atom=""/g, '').replace(/ contenteditable="false"/g, '');
}
