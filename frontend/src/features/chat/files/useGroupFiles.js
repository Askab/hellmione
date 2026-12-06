import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchGroupFiles } from '../../../api/chat';
import { useRealtimeEvent } from '../../../realtime/useRealtimeEvent';

export const EMPTY_FILTERS = { q: '', ext: '', uploader_id: '', from: '', to: '' };
export const DEFAULT_SORT = { sort: 'date', direction: 'desc' };
const SEARCH_DELAY_MS = 300;

const toRequest = (filters) => ({ ...filters, ext: filters.ext ? [filters.ext] : [] });

/**
 * The files of a group for the Files window: the first page is (re)loaded whenever the
 * filters or the order (`sort`, `direction`) change (search text debounced), `loadMore()`
 * appends the next page. Reloads when a message arrives or is deleted in the group.
 */
export function useGroupFiles(groupId, filters, { load = fetchGroupFiles, delay = SEARCH_DELAY_MS } = {}) {
  // `key`: which request the data belongs to; a different key means it is still loading
  const [state, setState] = useState({ key: null, status: 'loading', files: [], hasMore: false, loadingMore: false });
  const [facets, setFacets] = useState({ extensions: [], uploaders: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  // Only the search text waits for the user to stop typing
  const [query, setQuery] = useState(filters.q);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(filters.q), filters.q ? delay : 0);
    return () => clearTimeout(timer);
  }, [filters.q, delay]);

  const { ext, uploader_id: uploaderId, from, to, sort = DEFAULT_SORT.sort, direction = DEFAULT_SORT.direction, kind = '' } = filters;
  const key = JSON.stringify([groupId, query, ext, uploaderId, from, to, sort, direction, kind, reloadKey]);
  const request = () => toRequest({ q: query, ext, uploader_id: uploaderId, from, to, sort, direction, ...(kind ? { kind } : {}) });

  useEffect(() => {
    const id = ++requestId.current;
    load(groupId, request())
      .then((response) => {
        if (id !== requestId.current) return; // an older search answered late
        setState({ key, status: 'ready', files: response.files, hasMore: response.has_more, loadingMore: false });
        if (response.extensions) setFacets({ extensions: response.extensions, uploaders: response.uploaders ?? [] });
      })
      .catch(() => {
        if (id === requestId.current) setState({ key, status: 'error', files: [], hasMore: false, loadingMore: false });
      });
    // `key` covers every input of request()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, groupId, load]);

  const loadMore = useCallback(() => {
    const last = state.files.at(-1);
    if (!last || !state.hasMore || state.loadingMore) return;
    const id = requestId.current;
    setState((current) => ({ ...current, loadingMore: true }));
    load(groupId, request(), last.cursor)
      .then((response) => {
        if (id !== requestId.current) return;
        setState((current) => ({
          ...current,
          files: [...current.files, ...response.files],
          hasMore: response.has_more,
          loadingMore: false,
        }));
      })
      .catch(() => {
        if (id === requestId.current) setState((current) => ({ ...current, loadingMore: false }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, key, groupId, load]);

  const reloadOnChange = (data) => {
    if (Number(data?.group_id) === groupId) setReloadKey((key) => key + 1);
  };
  useRealtimeEvent('message.new', reloadOnChange);
  useRealtimeEvent('message.deleted', reloadOnChange);
  useRealtimeEvent('message.edited', reloadOnChange);

  // While a new search loads, the previous results stay visible
  const status = state.key === key ? state.status : 'loading';
  return { ...state, status, facets, loadMore, searching: filters.q !== query };
}
