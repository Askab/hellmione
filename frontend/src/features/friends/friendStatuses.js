import { STATUSES } from '../chat/statuses';

// The statuses one can choose (in MSN's order); Invisible shows as "Appear offline"
export const CHOOSABLE_STATUSES = [1, 3, 2, 5, 6, 4].map((id) => ({
  id,
  ...STATUSES[id],
  label: id === 4 ? 'Appear offline' : STATUSES[id].label,
}));

export const PERSONAL_MESSAGE_MAX = 300;
