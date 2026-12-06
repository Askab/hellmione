import { useEffect } from 'react';
import { sendPresenceHeartbeat, sendPresenceLeave } from '../../api/friends';

export const HEARTBEAT_MS = 30_000;

function newTabId() {
  return globalThis.crypto?.randomUUID?.() ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Keeps the user online while this tab is open: a heartbeat now, every 30 s and when the tab
 * becomes visible or the network returns; a goodbye when the tab closes. Each tab has its own id,
 * so closing one of several tabs doesn't make the user look offline.
 */
export function usePresence(enabled = true, { heartbeat = sendPresenceHeartbeat, leave = sendPresenceLeave } = {}) {
  useEffect(() => {
    if (!enabled) return undefined;
    const tabId = newTabId();
    const beat = () => heartbeat(tabId).catch(() => {});
    const onVisible = () => document.visibilityState === 'visible' && beat();
    const goodbye = () => leave(tabId).catch(() => {});

    beat();
    const timer = setInterval(beat, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', beat);
    window.addEventListener('pagehide', goodbye);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', beat);
      window.removeEventListener('pagehide', goodbye);
      // Logging out / leaving the logged-in part of the app
      goodbye();
    };
  }, [enabled, heartbeat, leave]);
}
