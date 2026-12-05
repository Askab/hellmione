import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMessage,
  editMessage,
  fetchGroup,
  fetchMessage,
  fetchMessages,
  markGroupRead,
  sendMessage,
  sendTyping,
} from '../../api/chat';
import { ApiError } from '../../api/client';
import { renderWithProviders } from '../../test/renderWithProviders';
import ChatView from './ChatView';

vi.mock('../../api/chat');

const SANTY = { id: 1, name: 'Santy', html_name: 'Santy', title: 'Lowcost Dev', status_id: 1, avatar_url: null, nameplate_url: null };
const LEON = { id: 2, name: 'Leon', html_name: '<b>Leon</b>', title: 'DSO Agent', status_id: 7, avatar_url: null, nameplate_url: '/api/files/30' };

const GROUP = {
  id: 5,
  type: 'group',
  name: 'Sörösdisznaj',
  name_html: 'Sörösdisznaj',
  title: 'Összeröffenő',
  avatar_url: null,
  members: [SANTY, LEON],
};

function message(id, author, html, extra = {}) {
  return {
    id,
    group_id: 5,
    type: 'message',
    html,
    author,
    is_own: author.id === SANTY.id,
    reply_to: null,
    files: [],
    created_at: `2026-06-27T21:${String(id).padStart(2, '0')}:00Z`,
    edited: false,
    ...extra,
  };
}

function renderChat() {
  return renderWithProviders(null, {
    url: '/groups/5',
    auth: { user: { id: 1, name: 'Santy' } },
    routes: <Route path="/groups/:groupId" element={<ChatView />} />,
  });
}

describe('ChatView', () => {
  beforeEach(() => {
    vi.mocked(fetchGroup).mockResolvedValue(GROUP);
    vi.mocked(fetchMessages).mockResolvedValue([
      message(1, LEON, '<p>Awwww Yeah</p>'),
      message(2, LEON, '<p>Gyere call</p>'),
      message(3, SANTY, '<p>Megyek</p>'),
    ]);
    vi.mocked(markGroupRead).mockResolvedValue(null);
    vi.mocked(sendTyping).mockResolvedValue(null);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('shows the group, its messages and members', async () => {
    const { groups } = renderChat();

    expect(await screen.findByRole('heading', { name: 'Sörösdisznaj' })).toBeInTheDocument();
    expect(screen.getByText('Awwww Yeah')).toBeInTheDocument();
    expect(screen.getByText('Megyek').closest('.message__content')).toHaveClass('is-own');
    expect(screen.getByRole('heading', { name: 'Members: 2 (Available: 1)' })).toBeInTheDocument();
    expect(markGroupRead).toHaveBeenCalledWith(5);
    expect(groups.markReadLocally).toHaveBeenCalledWith(5);
  });

  it('groups consecutive messages of the same author', async () => {
    renderChat();
    await screen.findByText('Gyere call');

    const items = screen.getAllByRole('listitem').filter((item) => item.classList.contains('message'));
    expect(items[0]).not.toHaveClass('message--compact');
    expect(items[1]).toHaveClass('message--compact');
    expect(items[2]).not.toHaveClass('message--compact');
  });

  it('sends a message with Enter and shows it', async () => {
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>Hello there</p>'));
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByLabelText('Message'), 'Hello there{Enter}');

    expect(sendMessage).toHaveBeenCalledWith(5, 'Hello there', undefined);
    expect(await screen.findByText('Hello there')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  it('adds a new line with Shift+Enter instead of sending', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByLabelText('Message'), 'a{Shift>}{Enter}{/Shift}b');

    expect(sendMessage).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Message')).toHaveValue('a\nb');
  });

  it('replies to a message', async () => {
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>ok</p>'));
    renderChat();
    const original = (await screen.findByText('Gyere call')).closest('li');

    await userEvent.click(within(original).getByRole('button', { name: 'Reply' }));
    expect(screen.getByText('Replying to Leon')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Message'), 'ok{Enter}');

    expect(sendMessage).toHaveBeenCalledWith(5, 'ok', 2);
    expect(screen.queryByText('Replying to Leon')).not.toBeInTheDocument();
  });

  it('edits own messages only', async () => {
    vi.mocked(editMessage).mockResolvedValue(message(3, SANTY, '<p>Megyek már</p>', { edited: true }));
    renderChat();
    const own = (await screen.findByText('Megyek')).closest('li');
    const others = screen.getByText('Gyere call').closest('li');

    expect(within(others).queryByRole('button', { name: 'Edit message' })).not.toBeInTheDocument();

    await userEvent.click(within(own).getByRole('button', { name: 'Edit message' }));
    const input = screen.getByLabelText('Message');
    expect(input).toHaveValue('Megyek');

    await userEvent.type(input, ' már{Enter}');

    expect(editMessage).toHaveBeenCalledWith(3, 'Megyek már');
    expect(await screen.findByText('Megyek már')).toBeInTheDocument();
    expect(screen.getByText('(edited)')).toBeInTheDocument();
  });

  it('edits the last own message with Arrow Up', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByLabelText('Message'), '{ArrowUp}');

    expect(screen.getByText('Editing message')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('Megyek');
  });

  it('deletes own messages after confirmation', async () => {
    vi.mocked(deleteMessage).mockResolvedValue(null);
    renderChat();
    const own = (await screen.findByText('Megyek')).closest('li');

    await userEvent.click(within(own).getByRole('button', { name: 'Delete message' }));

    expect(deleteMessage).toHaveBeenCalledWith(3);
    expect(screen.queryByText('Megyek')).not.toBeInTheDocument();
  });

  it('shows a send error and keeps the text', async () => {
    vi.mocked(sendMessage).mockRejectedValue(new ApiError(500, null));
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByLabelText('Message'), 'lost?{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send/i);
    expect(screen.getByLabelText('Message')).toHaveValue('lost?');
  });

  it('sends a throttled typing notification', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByLabelText('Message'), 'abc');

    expect(sendTyping).toHaveBeenCalledTimes(1);
    expect(sendTyping).toHaveBeenCalledWith(5);
  });

  // ── Realtime ─────────────────────────────────────────────────────────────

  it('adds messages from realtime events of this group only', async () => {
    vi.mocked(fetchMessage).mockResolvedValue(message(10, LEON, '<p>Live!</p>'));
    const { realtime } = renderChat();
    await screen.findByText('Megyek');

    act(() => realtime.bus.emit('message.new', { id: 99, group_id: 6 }));
    expect(fetchMessage).not.toHaveBeenCalled();

    act(() => realtime.bus.emit('message.new', { id: 10, group_id: 5 }));

    expect(await screen.findByText('Live!')).toBeInTheDocument();
    expect(fetchMessage).toHaveBeenCalledWith(10);
  });

  it('removes messages deleted elsewhere', async () => {
    const { realtime } = renderChat();
    await screen.findByText('Gyere call');

    act(() => realtime.bus.emit('message.deleted', { id: 2, group_id: 5 }));

    expect(screen.queryByText('Gyere call')).not.toBeInTheDocument();
  });

  it('shows who is typing, but not myself', async () => {
    const { realtime } = renderChat();
    await screen.findByText('Megyek');

    act(() => realtime.bus.emit('message.typing', { group_id: 5, user_id: 1, user_name: 'Santy' }));
    expect(screen.queryByText(/is typing/)).not.toBeInTheDocument();

    act(() => realtime.bus.emit('message.typing', { group_id: 5, user_id: 2, user_name: 'Leon' }));
    expect(screen.getByText('Leon is typing…')).toBeInTheDocument();
  });

  it('updates member status live', async () => {
    const { realtime } = renderChat();
    await screen.findByText('Megyek');

    act(() => realtime.bus.emit('user.statusUpdated', { user_id: 2, status_id: 1 }));

    expect(screen.getByRole('heading', { name: 'Members: 2 (Available: 2)' })).toBeInTheDocument();
  });

  it('shows the nameplate of members', async () => {
    renderChat();
    await screen.findByText('Megyek');

    const members = screen.getByRole('complementary', { name: 'Members' });
    const plates = within(members).getAllByTestId('nameplate');
    expect(plates.some((plate) => plate.classList.contains('nameplate--has-image'))).toBe(true);
  });

  it('shows an error when the conversation cannot be loaded', async () => {
    vi.mocked(fetchGroup).mockRejectedValue(new ApiError(404, null));
    renderChat();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i);
  });
});
