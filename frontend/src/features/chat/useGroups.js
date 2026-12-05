import { useContext } from 'react';
import { GroupsContext } from './GroupsContext';

export function useGroups() {
  const context = useContext(GroupsContext);
  if (!context) {
    throw new Error('useGroups must be used inside <GroupsProvider>');
  }
  return context;
}
