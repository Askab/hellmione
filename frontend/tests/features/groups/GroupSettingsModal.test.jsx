import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as groupsApi from '../../../src/api/groups';
import GroupSettingsModal from '../../../src/features/groups/GroupSettingsModal';
import { renderWithProviders } from '../../support/renderWithProviders';

vi.mock('../../../src/api/groups');

const member = (id, name) => ({ id, name, html_name: name, avatar_url: null });
const GROUP = {
  id: 5, type: 'group', name: 'Squad', title: 'Lakótelep', owner_id: 1, avatar_url: null,
  muted: false, muted_until: null, pinned: false,
  members: [member(1, 'Santy'), member(2, 'Leon')],
};

function renderSettings(group = GROUP, userId = 1, friends = [member(2, 'Leon'), member(3, 'Ada')]) {
  const onLeft = vi.fn();
  renderWithProviders(<GroupSettingsModal group={group} userId={userId} onClose={vi.fn()} onLeft={onLeft} />, { friends: { friends } });
  return { onLeft };
}

const open = (name) => userEvent.click(within(screen.getByRole('navigation', { name: 'Settings sections' })).getByRole('button', { name }));

describe('GroupSettingsModal', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    Object.values(groupsApi).forEach((fn) => vi.mocked(fn).mockResolvedValue?.(null));
  });

  it('lets the owner rename the group', async () => {
    renderSettings();

    const name = screen.getByLabelText('Group name');
    await userEvent.clear(name);
    await userEvent.type(name, 'New name');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(groupsApi.updateGroup).toHaveBeenCalledWith(5, { name: 'New name', title: 'Lakótelep' });
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('shows members read-only details to non-owners', async () => {
    renderSettings(GROUP, 2);

    expect(screen.getByText(/Only the boss \(Santy\) can change/)).toBeInTheDocument();
    await open('Members');
    expect(screen.getByText('Boss')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  it('the owner removes members; anyone invites friends who are not in yet', async () => {
    renderSettings();
    await open('Members');

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(window.confirm).toHaveBeenCalledWith('Remove Leon from the group?');
    expect(groupsApi.removeGroupMember).toHaveBeenCalledWith(5, 2);

    expect(screen.queryByRole('checkbox', { name: 'Leon' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Ada' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add to group' }));
    expect(groupsApi.addGroupMembers).toHaveBeenCalledWith(5, [3]);
  });

  it('mutes, unmutes and pins', async () => {
    renderSettings();
    await open('Notifications');

    await userEvent.click(screen.getByRole('button', { name: 'For 8 hours' }));
    expect(groupsApi.muteGroup).toHaveBeenCalledWith(5, 480);
    await userEvent.click(screen.getByRole('button', { name: 'Until I turn it back on' }));
    expect(groupsApi.muteGroup).toHaveBeenLastCalledWith(5, null);
    await userEvent.click(screen.getByRole('checkbox', { name: /Pin to the top/ }));
    expect(groupsApi.pinGroup).toHaveBeenCalledWith(5, true);
  });

  it('unmutes a muted conversation', async () => {
    renderSettings({ ...GROUP, muted: true, muted_until: '2999-12-31T23:59:59Z' });
    await open('Notifications');

    expect(screen.getByText('Muted until you turn it back on')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Unmute' }));
    expect(groupsApi.muteGroup).toHaveBeenCalledWith(5, 0);
  });

  it('clears my history and leaves the group', async () => {
    const { onLeft } = renderSettings();
    await open('Privacy');

    expect(screen.getByText(/the member who joined the earliest becomes the new boss/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear my history' }));
    expect(groupsApi.clearGroupHistory).toHaveBeenCalledWith(5);

    await userEvent.click(screen.getByRole('button', { name: 'Leave group' }));
    expect(groupsApi.leaveGroup).toHaveBeenCalledWith(5);
    expect(onLeft).toHaveBeenCalled();
  });

  it('shows an error and stays when leaving fails', async () => {
    vi.mocked(groupsApi.leaveGroup).mockRejectedValue({ status: 500 });
    const { onLeft } = renderSettings();
    await open('Privacy');

    await userEvent.click(screen.getByRole('button', { name: 'Leave group' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not leave the group.');
    expect(onLeft).not.toHaveBeenCalled();
  });

  it('private chats only have notifications and privacy, without leaving', () => {
    renderSettings({ ...GROUP, type: 'conversation', owner_id: null, name: 'Leon' });

    const nav = screen.getByRole('navigation', { name: 'Settings sections' });
    expect(within(nav).getAllByRole('button').map((button) => button.textContent)).toEqual(['Notifications', 'Privacy']);
  });
});
