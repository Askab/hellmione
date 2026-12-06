import { api } from './client';

// Running groups (owner / member) and my own settings of a conversation
// (see backend GroupManagementController)

// { id } of the new group
export function createGroup({ name, title = '', userIds = [] }) {
  return api.post('/api/groups', { name: name.trim(), title: title.trim() || null, user_ids: userIds });
}

export function updateGroup(groupId, changes) {
  return api.patch(`/api/groups/${groupId}`, changes);
}

export function uploadGroupPicture(groupId, image) {
  return api.upload(`/api/groups/${groupId}/picture`, { image });
}

export function removeGroupPicture(groupId) {
  return api.delete(`/api/groups/${groupId}/picture`);
}

// { added: [userId…] }
export function addGroupMembers(groupId, userIds) {
  return api.post(`/api/groups/${groupId}/members`, { user_ids: userIds });
}

export function removeGroupMember(groupId, userId) {
  return api.delete(`/api/groups/${groupId}/members/${userId}`);
}

export function leaveGroup(groupId) {
  return api.post(`/api/groups/${groupId}/leave`);
}

// minutes: 15 | 60 | 480 | 1440, null = until I turn it back on, 0 = unmute
export function muteGroup(groupId, minutes) {
  return api.put(`/api/groups/${groupId}/mute`, { minutes });
}

export function pinGroup(groupId, pinned) {
  return api.put(`/api/groups/${groupId}/pin`, { pinned });
}

// Hides the history so far, for me only
export function clearGroupHistory(groupId) {
  return api.post(`/api/groups/${groupId}/clear`);
}
