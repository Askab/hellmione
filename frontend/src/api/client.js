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
};
