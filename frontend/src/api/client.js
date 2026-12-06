// Shared HTTP client for the Laravel API (Sanctum SPA cookie auth).
// All paths are relative – in dev the Vite proxy forwards them to Laravel.

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.message ?? `Request failed with status ${status}`);
    this.status = status;
    this.data = data;
  }
}

function readCookie(name) {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export async function ensureCsrfCookie() {
  await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
}

async function send(method, path, body, options = {}) {
  const headers = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;

  // FormData (file uploads) sets its own multipart Content-Type with boundary
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  return fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined || isForm ? body : JSON.stringify(body),
    // keepalive: the request survives closing the tab (e.g. leaving a call)
    ...(options.keepalive ? { keepalive: true } : {}),
  });
}

export async function request(method, path, body, options) {
  let response = await send(method, path, body, options);

  // 419 = CSRF token expired: refresh it and retry once
  if (response.status === 419) {
    await ensureCsrfCookie();
    response = await send(method, path, body, options);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    throw new ApiError(response.status, data);
  }

  return data;
}

// XMLHttpRequest upload: fetch() can't report upload progress.
// `onProgress(fraction 0–1)`; `signal` (AbortSignal) cancels with an AbortError.
function xhrUpload(path, form, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', path);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    const xsrf = readCookie('XSRF-TOKEN');
    if (xsrf) xhr.setRequestHeader('X-XSRF-TOKEN', xsrf);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        // Not JSON (e.g. a proxy error page)
      }
      resolve({ status: xhr.status, data });
    };
    xhr.onerror = () => reject(new ApiError(0, { message: 'Network error' }));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    if (signal?.aborted) {
      xhr.abort();
      return;
    }
    xhr.send(form);
  });
}

async function uploadWithProgress(path, fields, options) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));

  let response = await xhrUpload(path, form, options);
  if (response.status === 419) {
    await ensureCsrfCookie();
    response = await xhrUpload(path, form, options);
  }
  if (response.status >= 200 && response.status < 300) return response.data;
  if (response.status === 401) window.dispatchEvent(new CustomEvent('auth:unauthorized'));
  throw new ApiError(response.status, response.data);
}

// The beginning of a text file (HTTP Range): { text, truncated }
async function getTextStart(path, maxBytes) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { Range: `bytes=0-${maxBytes - 1}` },
  });
  if (!response.ok) throw new ApiError(response.status, null);

  const total = Number(response.headers.get('Content-Range')?.split('/')[1]);
  const buffer = await response.arrayBuffer();
  // A cut may split a multi-byte character: the decoder replaces it instead of failing
  const text = new TextDecoder('utf-8').decode(buffer.byteLength > maxBytes ? buffer.slice(0, maxBytes) : buffer);
  const truncated = response.status === 206 ? total > maxBytes : buffer.byteLength > maxBytes;
  return { text, truncated };
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body, options) => request('POST', path, body, options),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  // Multipart upload: `fields` is an object of strings / Files
  upload: (path, fields) => {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    return request('POST', path, form);
  },
  // Multipart upload with progress (XMLHttpRequest)
  uploadWithProgress,
  // First `maxBytes` of a text file as a string
  getTextStart,
};
