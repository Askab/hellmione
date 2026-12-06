import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchGroups } from '../../api/chat';
import { useRealtimeEvent } from '../../realtime/useRealtimeEvent';
import { GroupsContext } from './GroupsContext';

const RELOAD_DELAY_MS = 300;

// The sidebar's group list. Reloaded (debounced) when messages or groups change,
// so unread counts, ordering and previews always come from the server.
export function GroupsProvider({ children }) {
  const [groups, setGroups] = useState([]);
  const [status, setStatus] = useState('loading');
  const timer = useRef(null);

  const load = useCallback(() => {
    return fetchGroups()
      .then((list) => {
        setGroups(list);
        setStatus('ready');
      })
      .catch(() => setStatus((current) => (current === 'ready' ? current : 'error')));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchGroups()
      .then((list) => {
        if (!cancelled) {
          setGroups(list);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
    };
  }, []);

  const scheduleReload = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(load, RELOAD_DELAY_MS);
  }, [load]);

  useRealtimeEvent('message.new', scheduleReload);
  useRealtimeEvent('message.edited', scheduleReload);
  useRealtimeEvent('message.deleted', scheduleReload);
  useRealtimeEvent('message.seenAt', scheduleReload);
  useRealtimeEvent('group.updated', scheduleReload);
  useRealtimeEvent('group.removed', scheduleReload);

  // Clear the badge right away when a conversation is opened
  const markReadLocally = useCallback((groupId) => {
    setGroups((current) =>
      current.map((group) =>
        group.id === Number(groupId) ? { ...group, unread_count: 0, unread_mentions_count: 0 } : group,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({ groups, status, reload: load, markReadLocally }),
    [groups, status, load, markReadLocally],
  );

  return <GroupsContext value={value}>{children}</GroupsContext>;
}
