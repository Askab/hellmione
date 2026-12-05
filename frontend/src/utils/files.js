export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp';

// Client-side check before uploading; the backend validates again.
// Returns an error message or null.
export function validateImageFile(file, maxMb) {
  if (!file) return 'Please choose a file.';

  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!IMAGE_EXTENSIONS.includes(extension)) {
    return 'Only PNG, JPG, JPEG, GIF and WebP images are allowed.';
  }

  if (file.size > maxMb * 1024 * 1024) {
    return `The image must be at most ${maxMb} MB.`;
  }

  return null;
}

// First validation message for a field from an ApiError (422), or a fallback.
export function uploadErrorMessage(error, field = 'image') {
  if (error?.status === 422) {
    return error.data?.errors?.[field]?.[0] ?? error.data?.message ?? 'Invalid file.';
  }
  if (error?.status === 413) return 'The file is too large.';
  return 'Upload failed. Please try again.';
}

// Emoticon name suggested from a file name: "Happy Face!.png" → "Happy_Face_"
export function nameFromFile(fileName) {
  const base = fileName.replace(/\.[^.]+$/, '');
  return base.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 50) || 'emoticon';
}
