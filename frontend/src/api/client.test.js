import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from './client';

function jsonResponse(status, data) {
  return new Response(data === undefined ? null : JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('api client', () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    document.cookie = 'XSRF-TOKEN=abc%3D123';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('sends cookies, JSON headers and the decoded XSRF token', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

    const data = await api.post('/api/test', { a: 1 });

    expect(data).toEqual({ ok: true });
    const [path, options] = fetchMock.mock.calls[0];
    expect(path).toBe('/api/test');
    expect(options.method).toBe('POST');
    expect(options.credentials).toBe('include');
    expect(options.body).toBe(JSON.stringify({ a: 1 }));
    expect(options.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': 'abc=123',
    });
  });

  it('does not send a body or content type for GET', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await api.get('/api/test');

    const [, options] = fetchMock.mock.calls[0];
    expect(options.body).toBeUndefined();
    expect(options.headers['Content-Type']).toBeUndefined();
  });

  it('returns null for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.post('/api/logout')).resolves.toBeNull();
  });

  it('refreshes the CSRF cookie and retries once after 419', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    const data = await api.post('/api/test', {});

    expect(data).toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
      '/api/test',
      '/sanctum/csrf-cookie',
      '/api/test',
    ]);
  });

  it('throws ApiError with status and validation data on 422', async () => {
    const body = { message: 'Invalid', errors: { email: ['Required'] } };
    fetchMock.mockResolvedValue(jsonResponse(422, body));

    const error = await api.post('/api/test', {}).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.data).toEqual(body);
    expect(error.message).toBe('Invalid');
  });

  it('dispatches auth:unauthorized on 401', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Unauthenticated.' }));
    const listener = vi.fn();
    window.addEventListener('auth:unauthorized', listener);

    await expect(api.get('/api/user')).rejects.toMatchObject({ status: 401 });

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('auth:unauthorized', listener);
  });

  it('throws ApiError even when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Server Error', { status: 500 }));

    const error = await api.get('/api/test').catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
    expect(error.data).toBeNull();
  });

  it('uploads FormData without a JSON content type', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    const file = new File(['img'], 'plate.png', { type: 'image/png' });

    await api.upload('/api/profile/nameplate', { image: file });

    const [path, options] = fetchMock.mock.calls[0];
    expect(path).toBe('/api/profile/nameplate');
    expect(options.method).toBe('POST');
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get('image')).toBe(file);
    expect(options.headers['Content-Type']).toBeUndefined();
    expect(options.headers['X-XSRF-TOKEN']).toBe('abc=123');
  });
});
