import { useCallback, useRef, useState } from 'react';
import { searchMessages } from '../../../api/chat';
import { parseSearch } from './searchQuery';

const IDLE = { open: false, status: 'idle', text: '', params: null, words: [], problems: [], results: [], total: 0, hasMore: false, loadingMore: false, sort: 'newest' };

/**
 * Message search of one conversation (the results panel). `search(text)` parses the filters
 * (members for "from:"), `setSort()` reorders, `loadMore()` pages, `close()` ends it.
 * Late answers of an older search are dropped.
 */
export function useMessageSearch(groupId, members = [], { load = searchMessages } = {}) {
  const [state, setState] = useState(IDLE);
  const requestId = useRef(0);

  const run = useCallback(
    (text, sort) => {
      const { params, problems, words } = parseSearch(text, members);
      const id = ++requestId.current;
      if (problems.length) {
        setState({ ...IDLE, open: true, status: 'invalid', text, problems, sort });
        return;
      }
      setState((current) => ({ ...IDLE, open: true, status: 'loading', text, params, words, sort, results: current.text === text ? current.results : [] }));
      load(groupId, { ...params, sort })
        .then((response) => {
          if (id !== requestId.current) return;
          setState((current) => ({ ...current, status: 'ready', results: response.messages, total: response.total ?? response.messages.length, hasMore: response.has_more }));
        })
        .catch(() => {
          if (id === requestId.current) setState((current) => ({ ...current, status: 'error', results: [] }));
        });
    },
    [groupId, members, load],
  );

  const search = useCallback((text) => run(text, state.sort), [run, state.sort]);
  const setSort = useCallback((sort) => run(state.text, sort), [run, state.text]);

  const loadMore = useCallback(() => {
    const last = state.results.at(-1);
    if (!last || !state.hasMore || state.loadingMore) return;
    const id = requestId.current;
    setState((current) => ({ ...current, loadingMore: true }));
    load(groupId, { ...state.params, sort: state.sort, cursor: last.id })
      .then((response) => {
        if (id !== requestId.current) return;
        setState((current) => ({ ...current, results: [...current.results, ...response.messages], hasMore: response.has_more, loadingMore: false }));
      })
      .catch(() => {
        if (id === requestId.current) setState((current) => ({ ...current, loadingMore: false }));
      });
  }, [state, groupId, load]);

  const close = useCallback(() => {
    requestId.current += 1;
    setState(IDLE);
  }, []);

  return { ...state, search, setSort, loadMore, close };
}
