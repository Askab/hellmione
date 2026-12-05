// Formatting options of the mini editor.
// Keep in sync with backend/config/formatting.php (the server enforces the same limits).

export const TAG_FORMATS = {
  bold: { tag: 'b', matches: ['B', 'STRONG'], label: 'Bold', shortcut: 'b' },
  italic: { tag: 'i', matches: ['I', 'EM'], label: 'Italic', shortcut: 'i' },
  underline: { tag: 'u', matches: ['U'], label: 'Underline', shortcut: 'u' },
  strike: { tag: 's', matches: ['S', 'DEL', 'STRIKE'], label: 'Strikethrough' },
  subscript: { tag: 'sub', matches: ['SUB'], label: 'Subscript', excludes: 'superscript' },
  superscript: { tag: 'sup', matches: ['SUP'], label: 'Superscript', excludes: 'subscript' },
};

// CSS properties set on <span style> (element.style names)
export const STYLE_FORMATS = ['color', 'backgroundColor', 'fontSize', 'fontFamily'];

export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 22;
export const FONT_SIZES = [10, 12, 14, 16, 18, 20, 22];

export const FONT_FAMILIES = [
  'Harry P',
  'Pricedown',
  'Silent Hell of Cheryl',
  'Wednesday',
  'RansomNote',
  'Baby Gemoy',
  'Resident Evil Large',
  'Roboto Black',
  'Uni Sans Thin',
  'Uni Sans Heavy',
  'Arial',
  'Georgia',
  'Courier New',
  'Comic Sans MS',
  'Tahoma',
];
