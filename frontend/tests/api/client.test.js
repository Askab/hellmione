import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../src/api/client';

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

  describe('uploadWithProgress', () => {
    class FakeXHR {
      static instances = [];

      constructor() {
        this.headers = {};
        this.upload = {};
        FakeXHR.instances.push(this);
      }

      open(method, path) {
        Object.assign(this, { method, path });
      }

      setRequestHeader(name, value) {
        this.headers[name] = value;
      }

      send(body) {
        this.body = body;
      }

      abort() {
        this.onabort?.();
      }

      respond(status, data) {
        this.status = status;
        this.responseText = data === undefined ? '' : JSON.stringify(data);
        this.onload();
      }
    }

    beforeEach(() => {
      FakeXHR.instances = [];
      vi.stubGlobal('XMLHttpRequest', FakeXHR);
    });

    it('posts the form with cookies and XSRF token, reports progress and resolves the JSON', async () => {
      const onProgress = vi.fn();
      const promise = api.uploadWithProgress('/api/attachments', { file: new Blob(['x']) }, { onProgress });
      const xhr = FakeXHR.instances[0];

      expect(xhr).toMatchObject({ method: 'POST', path: '/api/attachments', withCredentials: true });
      expect(xhr.headers['X-XSRF-TOKEN']).toBe('abc=123');
      expect(xhr.body).toBeInstanceOf(FormData);

      xhr.upload.onprogress({ lengthComputable: true, loaded: 25, total: 100 });
      expect(onProgress).toHaveBeenCalledWith(0.25);

      xhr.respond(201, { id: 7 });
      await expect(promise).resolves.toEqual({ id: 7 });
    });

    it('throws ApiError with the validation errors', async () => {
      const promise = api.uploadWithProgress('/api/attachments', { file: new Blob(['x']) });
      FakeXHR.instances[0].respond(422, { message: 'Bad', errors: { file: ['Bad'] } });

      await expect(promise).rejects.toMatchObject({ status: 422, data: { errors: { file: ['Bad'] } } });
    });

    it('retries once after 419', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
      const promise = api.uploadWithProgress('/api/attachments', { file: new Blob(['x']) });
      FakeXHR.instances[0].respond(419, {});
      await vi.waitFor(() => expect(FakeXHR.instances).toHaveLength(2));
      FakeXHR.instances[1].respond(201, { id: 1 });

      await expect(promise).resolves.toEqual({ id: 1 });
      expect(fetchMock).toHaveBeenCalledWith('/sanctum/csrf-cookie', { credentials: 'include' });
    });

    it('can be cancelled', async () => {
      const controller = new AbortController();
      const promise = api.uploadWithProgress('/api/attachments', { file: new Blob(['x']) }, { signal: controller.signal });

      controller.abort();

      await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    });
  });

  describe('getTextStart', () => {
    it('asks only for the first bytes and tells when the file is longer', async () => {
      fetchMock.mockResolvedValue(new Response('hello', { status: 206, headers: { 'Content-Range': 'bytes 0-4/5000' } }));

      const result = await api.getTextStart('/api/files/3', 5);

      expect(fetchMock).toHaveBeenCalledWith('/api/files/3', { credentials: 'include', headers: { Range: 'bytes=0-4' } });
      expect(result).toEqual({ text: 'hello', truncated: true });
    });

    it('handles servers that send the whole (short) file', async () => {
      fetchMock.mockResolvedValue(new Response('hi', { status: 200 }));

      expect(await api.getTextStart('/api/files/3', 100)).toEqual({ text: 'hi', truncated: false });
    });

    it('throws on errors', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

      await expect(api.getTextStart('/api/files/3', 100)).rejects.toMatchObject({ status: 404 });
    });
  });
});
