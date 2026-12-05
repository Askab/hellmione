// Per-browser emoji preferences (not auth data, so localStorage is fine)

const RECENT_KEY = 'hellmione.emoji.recent';
const TONE_KEY = 'hellmione.emoji.skinTone';
const RECENT_LIMIT = 27;

function read(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: preferences just aren't kept
  }
}

export function getRecentEmojiIds() {
  const value = read(RECENT_KEY, []);
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
}

export function addRecentEmoji(id) {
  write(RECENT_KEY, [id, ...getRecentEmojiIds().filter((existing) => existing !== id)].slice(0, RECENT_LIMIT));
}

export function getSkinTone() {
  const tone = Number(read(TONE_KEY, 0));
  return Number.isInteger(tone) && tone >= 0 && tone <= 5 ? tone : 0;
}

export function setSkinTone(tone) {
  write(TONE_KEY, tone);
}
