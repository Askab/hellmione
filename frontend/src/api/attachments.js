import { api } from './client';

// Chat attachments (see backend AttachmentController / FileController)

// { id, name, ext, kind: 'image'|'video'|'audio'|'text'|'file', mime, size (bytes), url }
export function uploadAttachment(file, { onProgress, signal } = {}) {
  return api.uploadWithProgress('/api/attachments', { file }, { onProgress, signal });
}

export function deleteAttachment(messageId, fileId) {
  return api.delete(`/api/messages/${messageId}/files/${fileId}`);
}

// Text/code preview: only the beginning of the file is downloaded
export const TEXT_PREVIEW_BYTES = 64 * 1024;

export function fetchTextPreview(url) {
  return api.getTextStart(url, TEXT_PREVIEW_BYTES);
}

export function downloadUrl(url) {
  return `${url}${url.includes('?') ? '&' : '?'}download=1`;
}
