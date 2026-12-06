import { useCallback, useEffect, useRef, useState } from 'react';
import { uploadAttachment } from '../../../api/attachments';
import { attachmentProblem, extensionOf, kindOf, MAX_ATTACHMENTS, nameForPastedFile } from './attachmentTypes';

let nextKey = 0;

// Only validation messages are shown as they are: server errors (5xx) may carry
// internal details (e.g. SQL with APP_DEBUG) that never belong on the screen
export function uploadErrorText(error) {
  if (error?.status === 413) return 'The file is too large for the server.';
  if (error?.status === 429) return 'Too many uploads. Please wait a moment.';
  if (error?.status === 422) return error.data?.errors?.file?.[0] ?? "This file can't be sent.";
  if (error?.status === 0) return 'Network error. Check your connection.';
  return 'Upload failed. Please try again.';
}

/**
 * Files attached in the composer. Each one starts uploading at once (with progress), so
 * sending only refers to the uploaded ids. Items:
 * { key, name, size, kind, previewUrl, progress 0–1, status: 'uploading'|'done'|'error', error, id }
 */
export function useAttachmentUploads({ upload = uploadAttachment } = {}) {
  const [items, setItems] = useState([]);
  const [problem, setProblem] = useState('');
  const controllers = useRef(new Map()); // key → AbortController
  // The latest items for callbacks (kept stable for the composer)
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const update = useCallback((key, changes) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)));
  }, []);

  const start = useCallback(
    (key, file) => {
      const controller = new AbortController();
      controllers.current.set(key, controller);
      update(key, { status: 'uploading', progress: 0, error: '' });

      upload(file, { signal: controller.signal, onProgress: (progress) => update(key, { progress }) })
        .then((uploaded) => update(key, { status: 'done', progress: 1, id: uploaded.id }))
        .catch((error) => {
          if (error?.name !== 'AbortError') update(key, { status: 'error', error: uploadErrorText(error) });
        })
        .finally(() => controllers.current.delete(key));
    },
    [upload, update],
  );

  const add = useCallback(
    (fileList) => {
      const files = [...(fileList ?? [])];
      if (files.length === 0) return;

      const room = MAX_ATTACHMENTS - itemsRef.current.length;
      const problems = [];
      const accepted = [];
      files.forEach((original) => {
        const name = nameForPastedFile(original);
        const file = name === original.name ? original : new File([original], name, { type: original.type });
        const reason = attachmentProblem(file);
        if (reason) problems.push(reason);
        else if (accepted.length >= room) problems.push(`You can send up to ${MAX_ATTACHMENTS} files at once.`);
        else accepted.push(file);
      });
      setProblem([...new Set(problems)].join(' '));

      const added = accepted.map((file) => {
        const kind = kindOf(extensionOf(file.name));
        return {
          key: `upload-${++nextKey}`,
          file,
          name: file.name,
          size: file.size,
          kind,
          previewUrl: kind === 'image' && globalThis.URL?.createObjectURL ? URL.createObjectURL(file) : null,
          progress: 0,
          status: 'uploading',
          error: '',
          id: null,
        };
      });
      setItems((current) => [...current, ...added]);
      added.forEach((item) => start(item.key, item.file));
    },
    [start],
  );

  const release = (item) => {
    controllers.current.get(item.key)?.abort();
    controllers.current.delete(item.key);
    if (item.previewUrl) URL.revokeObjectURL?.(item.previewUrl);
  };

  const remove = useCallback((key) => {
    const item = itemsRef.current.find((candidate) => candidate.key === key);
    if (item) release(item);
    setItems((current) => current.filter((candidate) => candidate.key !== key));
  }, []);

  const retry = useCallback(
    (key) => {
      const item = itemsRef.current.find((candidate) => candidate.key === key);
      if (item) start(key, item.file);
    },
    [start],
  );

  // After sending: forget the items (their files belong to the message now)
  const clear = useCallback(() => {
    itemsRef.current.forEach(release);
    setItems([]);
    setProblem('');
  }, []);

  useEffect(() => () => itemsRef.current.forEach(release), []);

  const uploading = items.some((item) => item.status === 'uploading');
  const failed = items.some((item) => item.status === 'error');

  return {
    items,
    problem,
    clearProblem: () => setProblem(''),
    add,
    remove,
    retry,
    clear,
    uploading,
    failed,
    ready: items.length > 0 && !uploading && !failed,
    fileIds: items.filter((item) => item.status === 'done').map((item) => item.id),
  };
}
