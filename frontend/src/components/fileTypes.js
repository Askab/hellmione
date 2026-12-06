// File type colours (like file managers): documents, sheets, archives, media, code…
const GROUPS = {
  pdf: ['pdf'],
  doc: ['doc', 'docx', 'rtf', 'txt', 'md'],
  sheet: ['xls', 'xlsx', 'csv', 'tsv'],
  archive: ['zip', 'rar', '7z'],
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'],
  video: ['mp4', 'webm'],
  audio: ['mp3', 'ogg', 'wav', 'm4a', 'flac'],
};

export function fileTypeGroup(ext = '') {
  const extension = ext.toLowerCase();
  return Object.keys(GROUPS).find((group) => GROUPS[group].includes(extension)) ?? 'code';
}
