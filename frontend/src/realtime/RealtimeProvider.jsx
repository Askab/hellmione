import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { createEcho, USER_EVENT, userChannel } from './createEcho';
import { EventBus } from './EventBus';
import { RealtimeContext } from './RealtimeContext';

// Connects to the websocket server while logged in and re-emits the backend's
// `{ type, data }` user events on an EventBus (see useRealtimeEvent).
export function RealtimeProvider({ children, connect = createEcho }) {
  const { user } = useAuth();
  const [bus] = useState(() => new EventBus());
  const [echo, setEcho] = useState(null);
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    if (!user) return undefined;

    let cancelled = false;
    let instance = null;

    api
      .get('/api/realtime/config')
      .then((config) => {
        if (cancelled) return;
        if (!config?.key) throw new Error('Realtime is not configured');

        instance = connect(config);
        instance
          .private(userChannel(user.id))
          .listen(USER_EVENT, (payload) => {
            const event = payload?.data;
            if (event?.type) bus.emit(event.type, event.data);
          });

        setEcho(instance);
        setStatus('connected');
      })
      .catch(() => {
        // The chat still works without live updates (manual reload)
        if (!cancelled) setStatus('unavailable');
      });

    return () => {
      cancelled = true;
      instance?.disconnect();
      setEcho(null);
    };
  }, [user, bus, connect]);

  const value = useMemo(() => ({ bus, echo, status }), [bus, echo, status]);

  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}
