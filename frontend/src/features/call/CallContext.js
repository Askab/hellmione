import { createContext } from 'react';

export const CallContext = createContext(null);

// Values that change many times a second during a call (speaking, connection quality):
// kept apart so only the call UI re-renders for them, not the whole app
export const CallLevelsContext = createContext({ speaking: new Set(), quality: 'unknown' });
