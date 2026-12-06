// Chat attachment rules – keep in sync with backend/config/file.php
// (accepted_mimes keys + text_extensions, max_file_size, max_attachments)

export const MAX_ATTACHMENTS = 10;
export const MAX_FILE_BYTES = 200 * 1000 * 1000;

const IMAGES = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];
const VIDEOS = ['mp4', 'webm'];
const AUDIOS = ['mp3', 'ogg', 'wav', 'm4a', 'flac'];
const DOCUMENTS = ['doc', 'docx', 'pdf', 'xlsx', 'xls', 'rtf', 'zip'];

// Source code → highlight.js language (null: plain text, no highlighting)
export const TEXT_LANGUAGES = {
  txt: null, log: null, csv: null, tsv: null,
  md: 'markdown', json: 'json', xml: 'xml', html: 'xml', htm: 'xml', svelte: 'xml', vue: 'xml',
  yml: 'yaml', yaml: 'yaml', toml: 'ini', ini: 'ini', conf: 'ini',
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', ts: 'typescript', tsx: 'typescript',
  php: 'php', py: 'python', rb: 'ruby', java: 'java', kt: 'kotlin', swift: 'swift', go: 'go', rs: 'rust',
  c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cs: 'csharp', dart: 'dart', lua: 'lua', pl: 'perl', r: 'r',
  sql: 'sql', sh: 'bash', bash: 'bash', bat: 'dos', ps1: 'powershell',
  css: 'css', scss: 'scss', less: 'less', diff: 'diff', patch: 'diff',
};

export const ACCEPTED_EXTENSIONS = [...IMAGES, ...VIDEOS, ...AUDIOS, ...DOCUMENTS, ...Object.keys(TEXT_LANGUAGES)];
export const ACCEPT_ATTRIBUTE = ACCEPTED_EXTENSIONS.map((ext) => `.${ext}`).join(',');

export function extensionOf(name = '') {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

// 'image' | 'video' | 'audio' | 'text' | 'file' (the backend sends `kind`; this is for local files)
export function kindOf(ext) {
  const extension = (ext ?? '').toLowerCase();
  if (IMAGES.includes(extension)) return 'image';
  if (VIDEOS.includes(extension)) return 'video';
  if (AUDIOS.includes(extension)) return 'audio';
  if (extension in TEXT_LANGUAGES) return 'text';
  return 'file';
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1000) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

// 75 → "1:15"
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

// Why a local file can't be attached ('' if it can)
export function attachmentProblem(file) {
  if (!ACCEPTED_EXTENSIONS.includes(extensionOf(file.name))) return `${file.name}: this file type can't be sent.`;
  if (file.size > MAX_FILE_BYTES) return `${file.name} is larger than ${formatBytes(MAX_FILE_BYTES)}.`;
  return '';
}

// Clipboard images are called "image.png": give them a unique, readable name
export function nameForPastedFile(file, now = new Date()) {
  if (file.name && file.name !== 'image.png') return file.name;
  const stamp = now.toISOString().slice(0, 19).replace(/[-:T]/g, '');
  return `pasted-${stamp}.${extensionOf(file.name) || 'png'}`;
}
