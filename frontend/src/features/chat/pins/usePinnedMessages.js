import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPinnedMessages } from '../../../api/chat';
import { useRealtimeEvent } from '../../../realtime/useRealtimeEvent';

/**
 * The pinned messages of a conversation while the list is `open`: loaded on opening, reloaded when
 * a message of the group is pinned/unpinned, edited or deleted. `removeLocally(id)` drops an unpinned
 * one at once.
 */
export function usePinnedMessages(groupId, open, { load = fetchPinnedMessages } = {}) {
  const [state, setState] = useState({ status: 'idle', messages: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    if (!open) return undefined;
    const id = ++requestId.current;
    load(groupId)
      .then((messages) => id === requestId.current && setState({ status: 'ready', messages }))
      .catch(() => id === requestId.current && setState({ status: 'error', messages: [] }));
    return () => {
      requestId.current += 1;
    };
  }, [groupId, open, load, reloadKey]);

  const reload = (data) => {
    if (open && Number(data?.group_id) === Number(groupId)) setReloadKey((key) => key + 1);
  };
  useRealtimeEvent('message.pinned', reload);
  useRealtimeEvent('message.edited', reload);
  useRealtimeEvent('message.deleted', reload);

  const removeLocally = useCallback((id) => {
    setState((current) => ({ ...current, messages: current.messages.filter((message) => message.id !== id) }));
  }, []);

  // Until the first answer after opening, it is loading
  const status = open && state.status === 'idle' ? 'loading' : state.status;
  return { ...state, status, removeLocally };
}
