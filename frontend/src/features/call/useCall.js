import { useContext } from 'react';
import { CallContext, CallLevelsContext } from './CallContext';

export function useCall() {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used inside <CallProvider>');
  }
  return context;
}

// { speaking: Set<userId>, quality } – only for the call UI (changes often)
export function useCallLevels() {
  return useContext(CallLevelsContext);
}
