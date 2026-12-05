// User statuses (backend config/user.php → statuses)
export const STATUSES = {
  1: { label: 'Available', color: '#2ee62e', online: true },
  2: { label: 'Away', color: '#f5c518', online: true },
  3: { label: 'Busy', color: '#ff4d4d', online: true },
  4: { label: 'Invisible', color: '#7a8288', online: false },
  5: { label: 'Gone pooping', color: '#b5793a', online: true },
  6: { label: 'Gone face washing', color: '#4da3ff', online: true },
  7: { label: 'Offline', color: '#7a8288', online: false },
};

export function statusOf(statusId) {
  return STATUSES[statusId] ?? STATUSES[7];
}
