import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FriendsButton from '../../../src/features/friends/FriendsButton';
import FriendsModal from '../../../src/features/friends/FriendsModal';
import { renderWithProviders } from '../../support/renderWithProviders';

const friend = (id, name, statusId, text = '', extra = {}) => ({
  id, name, html_name: name, status_id: statusId, status_text: text, avatar_url: null, nameplate_url: null, ...extra,
});

const FRIENDS = [friend(2, 'Leon', 3, 'Hunting zombies'), friend(3, 'Ada', 1), friend(4, 'Zed', 7, 'gone')];
const PROFILE = { id: 1, name: 'Santy', html_name: 'Santy', status_id: 1, preferred_status_id: 1, status_text: 'tmr moto baal', nameplate_url: '/api/files/30' };

function renderModal(friends = {}, onClose = vi.fn()) {
  const result = renderWithProviders(null, {
    url: '/',
    profile: { profile: PROFILE },
    friends: { friends: FRIENDS, ...friends },
    routes: <Route path="/" element={<FriendsModal onClose={onClose} />} />,
  });
  return { ...result, onClose };
}

describe('FriendsModal', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('shows my card with nameplate, status and personal message', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Friends' });
    expect(within(dialog).getByRole('button', { name: 'My status: Available' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'tmr moto baal' })).toBeInTheDocument();
    expect(dialog.querySelector('.friends-me')).toHaveClass('nameplate--has-image');
  });

  it('groups friends by online status like MSN', () => {
    renderModal();

    const online = screen.getByRole('region', { name: 'Available (2)' });
    expect(within(online).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      expect.stringContaining('Ada (Available)'),
      expect.stringContaining('Leon (Busy) – Hunting zombies'),
    ]);
    const offline = screen.getByRole('region', { name: 'Offline (1)' });
    expect(within(offline).getByText(/Zed/)).toBeInTheDocument();

    fireEvent.click(within(offline).getByRole('button', { name: /Offline/ }));
    expect(within(offline).queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('searches contacts by name or message', async () => {
    renderModal();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search contacts' }), 'zomb');

    expect(screen.getByRole('region', { name: 'Available (1)' })).toHaveTextContent('Leon');
    await userEvent.type(screen.getByRole('searchbox'), 'xyz');
    expect(screen.getByText('No contact matches “zombxyz”.')).toBeInTheDocument();
  });

  it('accepts and declines requests, cancels sent ones', async () => {
    const { friends } = renderModal({ incoming: [friend(5, 'Asker', 1)], outgoing: [friend(6, 'Asked', 7)] });

    const requests = screen.getByRole('region', { name: 'Friend requests (1)' });
    await userEvent.click(within(requests).getByRole('button', { name: 'Accept' }));
    expect(friends.accept).toHaveBeenCalledWith(5);
    await userEvent.click(within(requests).getByRole('button', { name: 'Decline Asker' }));
    expect(friends.decline).toHaveBeenCalledWith(5);

    const sent = screen.getByRole('region', { name: 'Sent requests (1)' });
    await userEvent.click(within(sent).getByRole('button', { name: /Sent requests/ }));
    await userEvent.click(within(sent).getByRole('button', { name: 'Cancel the request to Asked' }));
    expect(friends.cancel).toHaveBeenCalledWith(6);
  });

  it('adds a contact by email', async () => {
    const { friends } = renderModal();
    friends.request.mockResolvedValueOnce({ result: 'requested' }).mockRejectedValueOnce({ status: 422, data: { errors: { email: ['Nobody uses this email address.'] } } });

    await userEvent.click(screen.getByRole('button', { name: 'Add a contact' }));
    const email = screen.getByLabelText('Add a contact by email address');
    await userEvent.type(email, 'leon@example.com{Enter}');
    expect(friends.request).toHaveBeenCalledWith('leon@example.com');
    expect(await screen.findByText('Request sent.')).toBeInTheDocument();

    await userEvent.type(email, 'who@example.com{Enter}');
    expect(await screen.findByText('Nobody uses this email address.')).toBeInTheDocument();
  });

  it('changes my status and personal message', async () => {
    const { friends } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'My status: Available' }));
    await userEvent.click(within(screen.getByRole('listbox', { name: 'Choose your status' })).getByRole('button', { name: 'Appear offline' }));
    expect(friends.setMyStatus).toHaveBeenCalledWith({ status_id: 4 });

    await userEvent.click(screen.getByRole('button', { name: 'tmr moto baal' }));
    const input = screen.getByRole('textbox', { name: 'Personal message' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Back in 5{Enter}');
    expect(friends.setMyStatus).toHaveBeenLastCalledWith({ status_text: 'Back in 5' });
  });

  it('Escape cancels editing the message without closing the window', async () => {
    const { friends, onClose } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'tmr moto baal' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Personal message' }), ' x{Escape}');

    expect(friends.setMyStatus).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'tmr moto baal' })).toBeInTheDocument();
  });

  it('opens the conversation with a double click or Enter', async () => {
    const { friends, onClose } = renderModal();
    friends.openConversation.mockResolvedValue(42);

    await userEvent.dblClick(screen.getByRole('listitem', { name: /^Leon, Busy/ }));

    expect(friends.openConversation).toHaveBeenCalledWith(2);
    expect(onClose).toHaveBeenCalled();
    expect(await screen.findByText('route:/groups/42')).toBeInTheDocument();
  });

  it('removes a friend from the right-click menu after confirming', async () => {
    const { friends } = renderModal();

    fireEvent.contextMenu(screen.getByRole('listitem', { name: /^Ada/ }));
    const menu = screen.getByRole('menu', { name: 'Actions for Ada' });
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Remove friend' }));

    expect(window.confirm).toHaveBeenCalledWith('Remove Ada from your friends?');
    expect(friends.remove).toHaveBeenCalledWith(3);
  });

  it('closes with Escape', () => {
    const { onClose } = renderModal();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onClose).toHaveBeenCalled();
  });

  it('explains an empty list', () => {
    renderModal({ friends: [] });

    expect(screen.getByText(/No friends yet/)).toBeInTheDocument();
  });
});

describe('FriendsButton', () => {
  it('shows the number of waiting friend requests and opens the window', async () => {
    renderWithProviders(<FriendsButton />, { profile: { profile: PROFILE }, friends: { incoming: [friend(5, 'Asker', 1), friend(6, 'B', 1)] } });

    const button = screen.getByRole('button', { name: 'Friends (2 friend requests)' });
    expect(button).toHaveTextContent('2');

    await userEvent.click(button);
    expect(screen.getByRole('dialog', { name: 'Friends' })).toBeInTheDocument();
  });
});
