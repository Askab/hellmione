// Unicode emoji data (emojibase) + search. The data is loaded lazily on first use.

export const SKIN_TONES = [
  { tone: 0, label: 'Default', swatch: '#ffc83d' },
  { tone: 1, label: 'Light', swatch: '#f7dece' },
  { tone: 2, label: 'Medium-light', swatch: '#f3d2a2' },
  { tone: 3, label: 'Medium', swatch: '#d5ab88' },
  { tone: 4, label: 'Medium-dark', swatch: '#af7e57' },
  { tone: 5, label: 'Dark', swatch: '#7c533e' },
];

const TONE_MODIFIERS = ['1F3FB', '1F3FC', '1F3FD', '1F3FE', '1F3FF'];

// Picker sections (emojibase groups; group 2 = skin tone components, not shown)
export const EMOJI_CATEGORIES = [
  { id: 'people', label: 'Smileys & People', icon: '😀', groups: [0, 1] },
  { id: 'nature', label: 'Animals & Nature', icon: '🐱', groups: [3] },
  { id: 'food', label: 'Food & Drink', icon: '🍔', groups: [4] },
  { id: 'activities', label: 'Activities', icon: '⚽', groups: [6] },
  { id: 'travel', label: 'Travel & Places', icon: '✈️', groups: [5] },
  { id: 'objects', label: 'Objects', icon: '💡', groups: [7] },
  { id: 'symbols', label: 'Symbols', icon: '❤️', groups: [8] },
  { id: 'flags', label: 'Flags', icon: '🏁', groups: [9] },
];

const asList = (value) => (Array.isArray(value) ? value : value ? [value] : []);

// emojibase compact data + shortcode sets (first set's codes come first) → picker index
export function buildEmojiIndex(compact, ...shortcodeSets) {
  const emojis = compact
    .filter((entry) => entry.group !== undefined && entry.group !== 2)
    .sort((a, b) => a.order - b.order)
    .map((entry) => {
      const shortcodes = [...new Set(shortcodeSets.flatMap((set) => asList(set[entry.hexcode])))];
      return {
        id: entry.hexcode,
        unicode: entry.unicode,
        label: entry.label,
        group: entry.group,
        tags: entry.tags ?? [],
        shortcodes: shortcodes.length ? shortcodes : [entry.label.toLowerCase().replace(/[^a-z0-9]+/g, '_')],
        skins: entry.skins?.map((skin) => ({ hexcode: skin.hexcode, unicode: skin.unicode })) ?? null,
      };
    });

  return {
    emojis,
    byId: new Map(emojis.map((emoji) => [emoji.id, emoji])),
    byShortcode: new Map(emojis.flatMap((emoji) => emoji.shortcodes.map((code) => [code, emoji]))),
  };
}

let loading = null;

export function loadEmojiData() {
  loading ??= Promise.all([
    import('emojibase-data/en/compact.json'),
    import('emojibase-data/en/shortcodes/joypixels.json'),
    import('emojibase-data/en/shortcodes/iamcal.json'),
  ]).then(([compact, joypixels, iamcal]) => buildEmojiIndex(compact.default, joypixels.default, iamcal.default));
  return loading;
}

// The emoji in the chosen skin tone (single-tone variants only)
export function withSkinTone(emoji, tone) {
  if (!tone || !emoji.skins?.length) return emoji;
  const modifier = TONE_MODIFIERS[tone - 1];
  const skin = emoji.skins.find((candidate) =>
    candidate.hexcode
      .split('-')
      .filter((part) => TONE_MODIFIERS.includes(part))
      .every((part) => part === modifier),
  );
  return skin ? { ...emoji, unicode: skin.unicode } : emoji;
}

// Custom (server) emoticons in the picker's shape
export function toCustomEmoji(emoticon) {
  return {
    id: `custom:${emoticon.id}`,
    custom: true,
    label: emoticon.name,
    url: emoticon.url,
    shortcodes: [emoticon.name],
  };
}

function rank(emoji, query) {
  const codes = emoji.shortcodes.map((code) => code.toLowerCase());
  if (codes.some((code) => code === query)) return 0;
  if (codes.some((code) => code.startsWith(query))) return 1;
  if (codes.some((code) => code.includes(query))) return 2;
  if (emoji.label?.toLowerCase().includes(query)) return 3;
  if (emoji.tags?.some((tag) => tag.startsWith(query))) return 4;
  return null;
}

// Custom emoticons first on equal rank, then picker order
export function searchEmojis(index, customEmojis, rawQuery, limit = Infinity) {
  const query = rawQuery.trim().toLowerCase().replace(/^:|:$/g, '');
  if (!query) return [];

  return [...customEmojis, ...(index?.emojis ?? [])]
    .map((emoji, position) => ({ emoji, position, rank: rank(emoji, query) }))
    .filter((entry) => entry.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.position - b.position)
    .slice(0, limit)
    .map((entry) => entry.emoji);
}

// Exact `:shortcode:` lookup (custom names win over unicode shortcodes)
export function findByShortcode(index, customEmojis, code) {
  const lower = code.toLowerCase();
  return (
    customEmojis.find((emoji) => emoji.label.toLowerCase() === lower) ??
    index?.byShortcode.get(lower) ??
    null
  );
}
