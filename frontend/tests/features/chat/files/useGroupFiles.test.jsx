import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../../../src/realtime/EventBus';
import { RealtimeContext } from '../../../../src/realtime/RealtimeContext';
import { EMPTY_FILTERS, useGroupFiles } from '../../../../src/features/chat/files/useGroupFiles';

const file = (cursor, name = `f${cursor}.txt`) => ({ id: cursor, cursor, name, ext: 'txt', size: 1, url: `/api/files/${cursor}` });
const page = (files, extra = {}) => ({ files, has_more: false, ...extra });

function setup(load, initialFilters = EMPTY_FILTERS) {
  const bus = new EventBus();
  const wrapper = ({ children }) => <RealtimeContext value={{ bus, echo: null, status: 'connected' }}>{children}</RealtimeContext>;
  const hook = renderHook(({ filters }) => useGroupFiles(5, filters, { load, delay: 0 }), {
    wrapper,
    initialProps: { filters: initialFilters },
  });
  return { ...hook, bus };
}

describe('useGroupFiles', () => {
  it('loads the first page with the filter lists', async () => {
    const load = vi.fn(async () => page([file(2), file(1)], { extensions: ['txt'], uploaders: [{ id: 1, name: 'Santy' }] }));
    const { result } = setup(load);

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));

    expect(load).toHaveBeenCalledWith(5, { q: '', ext: [], uploader_id: '', from: '', to: '', sort: 'date', direction: 'desc' });
    expect(result.current.files.map((item) => item.name)).toEqual(['f2.txt', 'f1.txt']);
    expect(result.current.facets).toEqual({ extensions: ['txt'], uploaders: [{ id: 1, name: 'Santy' }] });
  });

  it('reloads with the filters (one extension as a list)', async () => {
    const load = vi.fn(async () => page([]));
    const { result, rerender } = setup(load);
    await waitFor(() => expect(result.current.status).toBe('ready'));

    rerender({ filters: { ...EMPTY_FILTERS, q: 'rep', ext: 'pdf', uploader_id: '2', from: '2026-01-01', to: '2026-02-01', sort: 'name', direction: 'asc' } });

    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith(5, { q: 'rep', ext: ['pdf'], uploader_id: '2', from: '2026-01-01', to: '2026-02-01', sort: 'name', direction: 'asc' }),
    );
  });

  it('ignores an older search that answers late', async () => {
    let answerFirst;
    const load = vi.fn()
      .mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; }))
      .mockResolvedValueOnce(page([file(9, 'new.txt')]));
    const { result, rerender } = setup(load);

    rerender({ filters: { ...EMPTY_FILTERS, ext: 'txt' } });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => answerFirst(page([file(1, 'old.txt')])));

    expect(result.current.files.map((item) => item.name)).toEqual(['new.txt']);
  });

  it('appends the next page from the last cursor', async () => {
    const load = vi.fn()
      .mockResolvedValueOnce(page([file(5), file(4)], { has_more: true, extensions: [] }))
      .mockResolvedValueOnce(page([file(3)]));
    const { result } = setup(load);
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    act(() => result.current.loadMore());

    await waitFor(() => expect(result.current.files).toHaveLength(3));
    expect(load).toHaveBeenLastCalledWith(5, expect.objectContaining({ sort: 'date', direction: 'desc' }), 4);
    expect(result.current.hasMore).toBe(false);
  });

  it('reloads when a message of the group arrives or is deleted', async () => {
    const load = vi.fn(async () => page([]));
    const { result, bus } = setup(load);
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => bus.emit('message.new', { group_id: 6 }));
    act(() => bus.emit('message.deleted', { group_id: 5 }));

    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it('reports a failed load', async () => {
    const { result } = setup(vi.fn(async () => { throw new Error('500'); }));

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('asks for one kind of file (the gallery)', async () => {
    const load = vi.fn(async () => page([]));
    setup(load, { ...EMPTY_FILTERS, kind: 'image' });

    await waitFor(() => expect(load).toHaveBeenCalledWith(5, expect.objectContaining({ kind: 'image' })));
  });
});
