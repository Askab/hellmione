import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/api/client';
import { nameFromFile, uploadErrorMessage, validateImageFile } from '../../src/utils/files';

function fileOf(name, sizeBytes) {
  const file = new File(['x'], name);
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

describe('validateImageFile', () => {
  it('accepts allowed image types within the size limit', () => {
    for (const name of ['a.png', 'b.JPG', 'c.jpeg', 'd.gif', 'e.webp']) {
      expect(validateImageFile(fileOf(name, 1024), 10)).toBeNull();
    }
  });

  it('rejects other file types', () => {
    expect(validateImageFile(fileOf('vector.svg', 10), 10)).toMatch(/only png/i);
    expect(validateImageFile(fileOf('noextension', 10), 10)).toMatch(/only png/i);
  });

  it('rejects files over the limit', () => {
    expect(validateImageFile(fileOf('big.png', 10 * 1024 * 1024 + 1), 10)).toMatch(/at most 10 MB/);
  });

  it('accepts a file exactly at the limit', () => {
    expect(validateImageFile(fileOf('ok.png', 5 * 1024 * 1024), 5)).toBeNull();
  });

  it('asks for a file when none is given', () => {
    expect(validateImageFile(undefined, 5)).toMatch(/choose a file/i);
  });
});

describe('uploadErrorMessage', () => {
  it('uses the validation message of the field', () => {
    const error = new ApiError(422, { message: 'Invalid', errors: { image: ['Too big.'] } });
    expect(uploadErrorMessage(error)).toBe('Too big.');
  });

  it('handles 413 and unknown errors', () => {
    expect(uploadErrorMessage(new ApiError(413, null))).toMatch(/too large/i);
    expect(uploadErrorMessage(new ApiError(500, null))).toMatch(/upload failed/i);
  });
});

describe('nameFromFile', () => {
  it('drops the extension and replaces unsupported characters', () => {
    expect(nameFromFile('Happy Face!.png')).toBe('Happy_Face_');
    expect(nameFromFile('trollface.gif')).toBe('trollface');
  });

  it('falls back when nothing usable is left', () => {
    expect(nameFromFile('.png')).toBe('emoticon');
  });

  it('limits the length to 50 characters', () => {
    expect(nameFromFile(`${'a'.repeat(80)}.png`)).toHaveLength(50);
  });
});
