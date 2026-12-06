const UNITS = [
  ['y', 365 * 24 * 3600],
  ['mo', 30 * 24 * 3600],
  ['d', 24 * 3600],
  ['h', 3600],
  ['m', 60],
];

// "now", "5m", "3h", "2d", "5mo", "1y" – for the conversation list
export function formatRelativeShort(iso, now = Date.now()) {
  if (!iso) return '';
  const seconds = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));

  for (const [unit, size] of UNITS) {
    if (seconds >= size) return `${Math.floor(seconds / size)}${unit}`;
  }
  return 'now';
}

const messageFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

// Date and time in the user's locale (e.g. "2026. 06. 27. 21:58")
export function formatMessageTime(iso) {
  return iso ? messageFormat.format(new Date(iso)) : '';
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// "Dec 6, 2026, 10:20" in the user's locale ('' without a date)
export function formatDateTime(iso) {
  return iso ? dateTimeFormat.format(new Date(iso)) : '';
}
