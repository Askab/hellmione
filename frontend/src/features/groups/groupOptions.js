// Mute choices (minutes; null = until I turn it back on)
export const MUTE_OPTIONS = [
  { minutes: 15, label: 'For 15 minutes' },
  { minutes: 60, label: 'For 1 hour' },
  { minutes: 480, label: 'For 8 hours' },
  { minutes: 1440, label: 'For 24 hours' },
  { minutes: null, label: 'Until I turn it back on' },
];

export const GROUP_NAME_MAX = 100;
export const MAX_GROUP_MEMBERS = 50;

export const isGroup = (group) => group?.type === 'group';
export const isOwner = (group, userId) => isGroup(group) && group.owner_id === userId;

// "Muted until 18:30" / "Muted until you turn it back on"
export function mutedLabel(mutedUntil, now = new Date()) {
  if (!mutedUntil) return '';
  const until = new Date(mutedUntil);
  if (until.getFullYear() >= 2999) return 'Muted until you turn it back on';
  const sameDay = until.toDateString() === now.toDateString();
  const time = until.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `Muted until ${sameDay ? time : `${until.toLocaleDateString()} ${time}`}`;
}
