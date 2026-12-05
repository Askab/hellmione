import { useContext, useEffect, useRef } from 'react';
import { RealtimeContext } from './RealtimeContext';

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used inside <RealtimeProvider>');
  }
  return context;
}

// Calls `handler(data)` for every realtime event of `type` (e.g. 'message.new').
// The latest handler is used without resubscribing on every render.
export function useRealtimeEvent(type, handler) {
  const { bus } = useRealtime();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => bus.on(type, (data) => handlerRef.current(data)), [bus, type]);
}
