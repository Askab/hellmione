import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useMessageSearch } from '../../../../src/features/chat/search/useMessageSearch';

const MEMBERS = [{ id: 2, name: 'Leon' }];
const hit = (id) => ({ id, html: `<p>hit ${id}</p>`, files: [] });

describe('useMessageSearch', () => {
  it('searches with the parsed filters and the order', async () => {
    const load = vi.fn(async () => ({ messages: [hit(9)], total: 1, has_more: false }));
    const { result } = renderHook(() => useMessageSearch(5, MEMBERS, { load }));

    act(() => result.current.search('from:Leon evil'));
    expect(result.current).toMatchObject({ open: true, status: 'loading' });

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(load).toHaveBeenCalledWith(5, { from: 2, q: 'evil', sort: 'newest' });
    expect(result.current).toMatchObject({ total: 1, words: ['evil'] });

    act(() => result.current.setSort('oldest'));
    await waitFor(() => expect(load).toHaveBeenLastCalledWith(5, { from: 2, q: 'evil', sort: 'oldest' }));
  });

  it('shows problems instead of searching', () => {
    const load = vi.fn();
    const { result } = renderHook(() => useMessageSearch(5, MEMBERS, { load }));

    act(() => result.current.search('from:Nobody'));

    expect(result.current).toMatchObject({ open: true, status: 'invalid', problems: ['No member called “Nobody”.'] });
    expect(load).not.toHaveBeenCalled();
  });

  it('loads more after the last hit and drops late answers', async () => {
    let answerOld;
    const load = vi.fn()
      .mockImplementationOnce(() => new Promise((resolve) => { answerOld = resolve; }))
      .mockResolvedValueOnce({ messages: [hit(9), hit(8)], total: 3, has_more: true })
      .mockResolvedValueOnce({ messages: [hit(7)], total: null, has_more: false });
    const { result } = renderHook(() => useMessageSearch(5, MEMBERS, { load }));

    act(() => result.current.search('old'));
    act(() => result.current.search('new'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => answerOld({ messages: [hit(1)], total: 1, has_more: false }));
    expect(result.current.results.map((message) => message.id)).toEqual([9, 8]);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.results).toHaveLength(3));
    expect(load).toHaveBeenLastCalledWith(5, { q: 'new', sort: 'newest', cursor: 8 });
    expect(result.current.total).toBe(3);
  });

  it('closes', async () => {
    const { result } = renderHook(() => useMessageSearch(5, MEMBERS, { load: async () => ({ messages: [], total: 0, has_more: false }) }));
    act(() => result.current.search('x'));
    act(() => result.current.close());
    expect(result.current.open).toBe(false);
  });

  it('reports failures', async () => {
    const { result } = renderHook(() => useMessageSearch(5, MEMBERS, { load: async () => { throw new Error('500'); } }));
    act(() => result.current.search('x'));
    await waitFor(() => expect(result.current.status).toBe('error'));
  });
});
