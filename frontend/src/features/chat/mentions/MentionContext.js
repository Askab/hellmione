import { createContext } from 'react';

// For showing chips in messages: { membersById: Map, meId }
export const MentionContext = createContext({ membersById: new Map(), meId: null });
