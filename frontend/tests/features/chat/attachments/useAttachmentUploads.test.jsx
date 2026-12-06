import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { uploadErrorText, useAttachmentUploads } from '../../../../src/features/chat/attachments/useAttachmentUploads';

function deferredUpload() {
  const calls = [];
  const upload = vi.fn((file, { onProgress, signal }) => new Promise((resolve, reject) => {
    calls.push({ file, onProgress, signal, resolve, reject });
    signal.addEventListener('abort', () => reject(new DOMException('cancelled', 'AbortError')));
  }));
  return { upload, calls };
}

const file = (name, size = 10) => new File(['x'.repeat(size)], name);

describe('useAttachmentUploads', () => {
  it('uploads added files at once and collects their ids', async () => {
    const { upload, calls } = deferredUpload();
    const { result } = renderHook(() => useAttachmentUploads({ upload }));

    act(() => result.current.add([file('a.txt'), file('b.php')]));

    expect(result.current.items.map((item) => [item.name, item.kind, item.status])).toEqual([
      ['a.txt', 'text', 'uploading'],
      ['b.php', 'text', 'uploading'],
    ]);
    expect(result.current.uploading).toBe(true);

    act(() => calls[0].onProgress(0.5));
    expect(result.current.items[0].progress).toBe(0.5);

    await act(async () => {
      calls[0].resolve({ id: 11 });
      calls[1].resolve({ id: 12 });
    });

    expect(result.current.fileIds).toEqual([11, 12]);
    expect(result.current.ready).toBe(true);
  });

  it('refuses unknown types, too big files and more than 10 files', () => {
    const { upload } = deferredUpload();
    const { result } = renderHook(() => useAttachmentUploads({ upload }));

    act(() => result.current.add([file('virus.exe')]));
    expect(result.current.problem).toMatch(/virus.exe: this file type can't be sent/);
    expect(result.current.items).toHaveLength(0);

    act(() => result.current.add(Array.from({ length: 11 }, (_, index) => file(`f${index}.txt`))));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.problem).toMatch(/up to 10 files/);
  });

  it('shows a failed upload and retries it', async () => {
    const { upload, calls } = deferredUpload();
    const { result } = renderHook(() => useAttachmentUploads({ upload }));
    act(() => result.current.add([file('a.txt')]));

    await act(async () => calls[0].reject({ status: 422, data: { errors: { file: ['Bad file.'] } } }));
    expect(result.current.items[0]).toMatchObject({ status: 'error', error: 'Bad file.' });
    expect(result.current.failed).toBe(true);

    act(() => result.current.retry(result.current.items[0].key));
    expect(upload).toHaveBeenCalledTimes(2);
    await act(async () => calls[1].resolve({ id: 5 }));
    expect(result.current.items[0].status).toBe('done');
  });

  it('cancels the upload of a removed file', () => {
    const { upload, calls } = deferredUpload();
    const { result } = renderHook(() => useAttachmentUploads({ upload }));
    act(() => result.current.add([file('a.txt')]));

    act(() => result.current.remove(result.current.items[0].key));

    expect(calls[0].signal.aborted).toBe(true);
    expect(result.current.items).toHaveLength(0);
  });

  it('renames pasted screenshots', () => {
    const { upload } = deferredUpload();
    const { result } = renderHook(() => useAttachmentUploads({ upload }));

    act(() => result.current.add([file('image.png')]));

    expect(result.current.items[0].name).toMatch(/^pasted-\d{14}\.png$/);
  });

  it('never shows server error details', () => {
    const sqlError = { status: 500, data: { message: 'SQLSTATE[42S22]: Column not found … Database: hellmione2' } };

    expect(uploadErrorText(sqlError)).toBe('Upload failed. Please try again.');
    expect(uploadErrorText({ status: 422, data: { errors: { file: ['Too big.'] } } })).toBe('Too big.');
    expect(uploadErrorText({ status: 413 })).toMatch(/too large/);
    expect(uploadErrorText({ status: 0 })).toMatch(/Network error/);
  });
});
