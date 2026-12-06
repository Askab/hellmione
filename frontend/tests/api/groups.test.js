import { describe, expect, it, vi } from 'vitest';
import * as groupsApi from '../../src/api/groups';
import { api } from '../../src/api/client';

vi.mock('../../src/api/client', () => ({
  api: { post: vi.fn(async () => ({})), patch: vi.fn(), put: vi.fn(), delete: vi.fn(), upload: vi.fn() },
}));

describe('groups api', () => {
  it('creates a group with trimmed fields', async () => {
    await groupsApi.createGroup({ name: '  Squad ', title: ' ', userIds: [2, 3] });
    expect(api.post).toHaveBeenCalledWith('/api/groups', { name: 'Squad', title: null, user_ids: [2, 3] });
  });

  it('calls the management endpoints', async () => {
    const file = new File(['x'], 'g.png');
    await groupsApi.updateGroup(5, { name: 'X' });
    await groupsApi.uploadGroupPicture(5, file);
    await groupsApi.removeGroupPicture(5);
    await groupsApi.addGroupMembers(5, [2]);
    await groupsApi.removeGroupMember(5, 2);
    await groupsApi.leaveGroup(5);
    await groupsApi.muteGroup(5, null);
    await groupsApi.pinGroup(5, true);
    await groupsApi.clearGroupHistory(5);

    expect(api.patch).toHaveBeenCalledWith('/api/groups/5', { name: 'X' });
    expect(api.upload).toHaveBeenCalledWith('/api/groups/5/picture', { image: file });
    expect(api.delete).toHaveBeenCalledWith('/api/groups/5/picture');
    expect(api.post).toHaveBeenCalledWith('/api/groups/5/members', { user_ids: [2] });
    expect(api.delete).toHaveBeenCalledWith('/api/groups/5/members/2');
    expect(api.post).toHaveBeenCalledWith('/api/groups/5/leave');
    expect(api.put).toHaveBeenCalledWith('/api/groups/5/mute', { minutes: null });
    expect(api.put).toHaveBeenCalledWith('/api/groups/5/pin', { pinned: true });
    expect(api.post).toHaveBeenCalledWith('/api/groups/5/clear');
  });
});
