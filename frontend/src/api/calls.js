import { api } from './client';

// Group calls (see backend CallController). Media flags: { muted, deafened, camera, screen }
export const callsApi = {
  // The call state or null
  get: (groupId) => api.get(`/api/groups/${groupId}/call`).then((response) => response.call),

  // { call, ice_servers }
  join: (groupId, media) => api.post(`/api/groups/${groupId}/call/join`, media),

  leave: (groupId, { keepalive = false } = {}) => api.post(`/api/groups/${groupId}/call/leave`, undefined, { keepalive }),

  heartbeat: (groupId, media) => api.post(`/api/groups/${groupId}/call/heartbeat`, media).then((response) => response.call),

  // signal: { type: 'offer'|'answer', sdp } or { type: 'candidate', candidate }
  sendSignal: (groupId, to, signal) => api.post(`/api/groups/${groupId}/call/signal`, { to, ...signal }),

  // An SDP from the one-time mailbox: { group_id, from, type, sdp }
  takeSignal: (id) => api.get(`/api/calls/signals/${encodeURIComponent(id)}`),

  // [{ group_id, participant_ids }] for the user's groups
  active: () => api.get('/api/calls/active').then((response) => response.calls),
};
