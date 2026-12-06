import { describe, expect, it, vi } from 'vitest';
import { fetchGroupFiles } from '../../src/api/chat';
import { api } from '../../src/api/client';

vi.mock('../../src/api/client', () => ({ api: { get: vi.fn(async () => ({ files: [] })) } }));

describe('fetchGroupFiles', () => {
  it('sends only the filters that are set', async () => {
    await fetchGroupFiles(5, { q: '  ', ext: [], uploader_id: '', from: '', to: '' });

    expect(api.get).toHaveBeenLastCalledWith('/api/groups/5/files');
  });

  it('encodes search, extensions, uploader, dates and the page cursor', async () => {
    await fetchGroupFiles(
      5,
      { q: 'a&b ', ext: ['pdf', 'png'], uploader_id: '2', from: '2026-01-01', to: '2026-02-01', sort: 'size', direction: 'asc' },
      'WyJ4IiwxXQ',
    );

    expect(api.get).toHaveBeenLastCalledWith(
      '/api/groups/5/files?q=a%26b&ext%5B%5D=pdf&ext%5B%5D=png&uploader_id=2&from=2026-01-01&to=2026-02-01&sort=size&direction=asc&cursor=WyJ4IiwxXQ',
    );
  });

  it('asks for one kind of file', async () => {
    await fetchGroupFiles(5, { kind: 'image' });

    expect(api.get).toHaveBeenLastCalledWith('/api/groups/5/files?kind=image');
  });
});
