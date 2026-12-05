// Theme settings as stored by the backend (`theme.data`), see storage/defaults/themes/Default.json.

export const ANIMATIONS = [
  { value: '', label: 'None' },
  { value: 'theme-flow', label: 'Flow' },
  { value: 'theme-aurora', label: 'Aurora' },
  { value: 'theme-glitch', label: 'Glitch' },
];

export const DEFAULT_THEME_DATA = {
  body: { animationClass: '', gradient: { colors: ['#2C2D32'], angle: 90 } },
  'accent-color': '#45CC2D',
  'bg-main-window': '#2C2D32',
  'bg-main-message-container': '#2C2D32',
  'opacity-window': 1,
  'group-name-color': '#B5E61D',
  'group-title-color': '#B5E61D',
  'my-message-color': '#55AF56',
  'other-message-color': '#F0F0F0',
  'title-brackets-color': '#499144',
};

export const COLOR_KEYS = [
  'accent-color',
  'bg-main-window',
  'bg-main-message-container',
  'group-name-color',
  'group-title-color',
  'my-message-color',
  'other-message-color',
  'title-brackets-color',
];

export const MAX_GRADIENT_COLORS = 8;

const HEX = /^#[0-9a-f]{6}$/i;

function hexOr(value, fallback) {
  return typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback.toLowerCase();
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

// Fills missing/invalid values from the default theme (legacy themes lack some keys).
export function normalizeThemeData(data = {}) {
  const gradient = data.body?.gradient ?? {};
  const colors = (Array.isArray(gradient.colors) ? gradient.colors : [])
    .filter((color) => HEX.test(color))
    .slice(0, MAX_GRADIENT_COLORS)
    .map((color) => color.toLowerCase());

  const animation = data.body?.animationClass ?? '';

  const normalized = {
    body: {
      animationClass: ANIMATIONS.some((option) => option.value === animation) ? animation : '',
      gradient: {
        colors: colors.length ? colors : [...DEFAULT_THEME_DATA.body.gradient.colors.map((c) => c.toLowerCase())],
        angle: Math.round(clamp(gradient.angle, 0, 360, DEFAULT_THEME_DATA.body.gradient.angle)),
      },
    },
    'opacity-window': clamp(data['opacity-window'], 0, 1, 1),
  };

  COLOR_KEYS.forEach((key) => {
    normalized[key] = hexOr(data[key], DEFAULT_THEME_DATA[key]);
  });

  return normalized;
}

export function hexToRgba(hex, alpha = 1) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function gradientCss(colors, angle) {
  // A single color still needs two stops for linear-gradient()
  const stops = colors.length === 1 ? [colors[0], colors[0]] : colors;
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
}

// CSS custom properties the app shell and settings use.
export function themeToCssVars(rawData) {
  const data = normalizeThemeData(rawData);
  const { colors, angle } = data.body.gradient;

  return {
    '--accent': data['accent-color'],
    '--accent-soft': hexToRgba(data['accent-color'], 0.55),
    '--accent-glow': hexToRgba(data['accent-color'], 0.35),
    '--app-bg': gradientCss(colors, angle),
    '--window-bg': hexToRgba(data['bg-main-window'], data['opacity-window']),
    '--message-container-bg': data['bg-main-message-container'],
    '--group-name-color': data['group-name-color'],
    '--group-title-color': data['group-title-color'],
    '--my-message-color': data['my-message-color'],
    '--other-message-color': data['other-message-color'],
    '--title-brackets-color': data['title-brackets-color'],
  };
}

export function applyThemeToElement(element, rawData) {
  const data = normalizeThemeData(rawData);

  Object.entries(themeToCssVars(data)).forEach(([name, value]) => {
    element.style.setProperty(name, value);
  });

  if (data.body.animationClass) {
    element.dataset.themeAnimation = data.body.animationClass;
  } else {
    delete element.dataset.themeAnimation;
  }
}
