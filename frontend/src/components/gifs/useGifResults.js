import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTrendingGifs, searchGifs } from '../../api/gifs';

const IDLE = { key: null, status: 'idle', items: [], page: 0, hasMore: false, loadingMore: false };

/**
 * Pages of trending GIFs (`{ type: 'trending' }`) or of a search (`{ type: 'search', q }`);
 * `null` loads nothing. `loadMore()` appends the next page; late answers of an older source are dropped.
 */
export function useGifResults(source) {
  const [state, setState] = useState(IDLE);
  const requestId = useRef(0);
  const key = source ? JSON.stringify(source) : null;

  const load = useCallback((page) => {
    const parsed = JSON.parse(key);
    return parsed.type === 'search' ? searchGifs(parsed.q, page) : fetchTrendingGifs(page);
  }, [key]);

  useEffect(() => {
    if (!key) return undefined;
    const id = ++requestId.current;
    load(1)
      .then((response) => {
        if (id === requestId.current) {
          setState({ key, status: 'ready', items: response.items ?? [], page: 1, hasMore: Boolean(response.has_next), loadingMore: false });
        }
      })
      .catch(() => {
        if (id === requestId.current) setState({ ...IDLE, key, status: 'error' });
      });
    return () => {
      requestId.current += 1;
    };
  }, [key, load]);

  const loadMore = useCallback(() => {
    if (state.key !== key || !state.hasMore || state.loadingMore) return;
    const id = requestId.current;
    setState((current) => ({ ...current, loadingMore: true }));
    load(state.page + 1)
      .then((response) => {
        if (id !== requestId.current) return;
        setState((current) => {
          // Pages of a live feed can overlap: no GIF twice
          const seen = new Set(current.items.map((gif) => gif.id));
          return {
            ...current,
            items: [...current.items, ...(response.items ?? []).filter((gif) => !seen.has(gif.id))],
            page: current.page + 1,
            hasMore: Boolean(response.has_next),
            loadingMore: false,
          };
        });
      })
      .catch(() => {
        if (id === requestId.current) setState((current) => ({ ...current, loadingMore: false, hasMore: false }));
      });
  }, [state, key, load]);

  if (!key) return { ...IDLE, loadMore };
  // A new source is loading until its first page arrives
  return state.key === key ? { ...state, loadMore } : { ...IDLE, status: 'loading', loadMore };
}
