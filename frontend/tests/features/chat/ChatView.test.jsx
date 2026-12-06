import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMessage,
  editMessage,
  fetchFrequentReactions,
  fetchGroup,
  fetchGroupFiles,
  fetchMessagesAround,
  fetchNewerMessages,
  fetchPinnedMessages,
  fetchMessage,
  fetchMessages,
  markGroupRead,
  searchMessages,
  sendMessage,
  sendTyping,
  setMessagePinned,
  toggleReaction,
} from '../../../src/api/chat';
import { deleteAttachment, uploadAttachment } from '../../../src/api/attachments';
import { ApiError } from '../../../src/api/client';
import { fetchFavoriteGifs, fetchGifCategories, fetchTrendingGifs, searchGifs } from '../../../src/api/gifs';
import { resetGifFavorites } from '../../../src/components/gifs/gifFavorites';
import { renderWithProviders } from '../../support/renderWithProviders';
import ChatView from '../../../src/features/chat/ChatView';

vi.mock('../../../src/api/chat');
vi.mock('../../../src/api/gifs');
vi.mock('../../../src/api/attachments', async (importOriginal) => ({
  ...(await importOriginal()),
  uploadAttachment: vi.fn(),
  deleteAttachment: vi.fn(),
  fetchTextPreview: vi.fn(async () => ({ text: '', truncated: false })),
}));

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
    reactions: [],
    pinned: false,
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
    vi.mocked(fetchFrequentReactions).mockResolvedValue({ emojis: ['😂'] });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('shows the group, its messages and members', async () => {
    const { groups } = renderChat();

    // The first test of the file also pays for loading the modules: allow more time
    expect(await screen.findByRole('heading', { name: 'Sörösdisznaj' }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText('Awwww Yeah')).toBeInTheDocument();
    expect(screen.getByText('Megyek').closest('.message__content')).toHaveClass('is-own');
    expect(screen.getByRole('heading', { name: 'Members: 2 (Available: 1)' })).toBeInTheDocument();
    // Marked read by an effect after the render
    await waitFor(() => expect(groups.markReadLocally).toHaveBeenCalledWith(5));
    expect(markGroupRead).toHaveBeenCalledWith(5);
  });

  it('groups consecutive messages of the same author', async () => {
    renderChat();
    await screen.findByText('Gyere call');

    const items = screen.getAllByRole('listitem').filter((item) => item.classList.contains('message'));
    expect(items[0]).not.toHaveClass('message--compact');
    expect(items[1]).toHaveClass('message--compact');
    expect(items[2]).not.toHaveClass('message--compact');
  });

  it('marks where the unread messages start until I write', async () => {
    vi.mocked(fetchGroup).mockResolvedValue({ ...GROUP, last_read_at: '2026-06-27T21:01:30Z' });
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>Jövök</p>'));
    renderChat();
    await screen.findByText('Gyere call');

    const line = screen.getByRole('separator', { name: 'New messages' });
    expect(line.nextElementSibling).toHaveTextContent('Gyere call');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Jövök{Enter}');
    await screen.findByText('Jövök');
    expect(screen.queryByRole('separator', { name: 'New messages' })).not.toBeInTheDocument();
  });

  it('shows no unread line when everything was read', async () => {
    vi.mocked(fetchGroup).mockResolvedValue({ ...GROUP, last_read_at: '2026-06-27T22:00:00Z' });
    renderChat();
    await screen.findByText('Gyere call');

    expect(screen.queryByRole('separator', { name: 'New messages' })).not.toBeInTheDocument();
  });

  it('sends a message with Enter and shows it', async () => {
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>Hello there</p>'));
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello there{Enter}');

    expect(sendMessage).toHaveBeenCalledWith(5, 'Hello there', undefined, [], null);
    expect(await screen.findByText('Hello there')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeEmptyDOMElement();
  });

  it('adds a new line with Shift+Enter instead of sending', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'a{Shift>}{Enter}{/Shift}b');

    expect(sendMessage).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Message' }).innerHTML).toMatch(/^a<br>b/);
  });

  it('replies to a message', async () => {
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>ok</p>'));
    renderChat();
    const original = (await screen.findByText('Gyere call')).closest('li');

    await userEvent.click(within(original).getByRole('button', { name: 'Reply' }));
    expect(screen.getByText('Replying to Leon')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'ok{Enter}');

    expect(sendMessage).toHaveBeenCalledWith(5, 'ok', 2, [], null);
    expect(screen.queryByText('Replying to Leon')).not.toBeInTheDocument();
  });

  // Opens the message menu with a right click and returns it
  function openMenu(text) {
    fireEvent.contextMenu(screen.getByText(text));
    return screen.getByRole('menu', { name: 'Message actions' });
  }

  it('edits own messages only', async () => {
    vi.mocked(editMessage).mockResolvedValue(message(3, SANTY, '<p>Megyek már</p>', { edited: true }));
    renderChat();
    await screen.findByText('Megyek');

    expect(within(openMenu('Gyere call')).queryByRole('menuitem', { name: /edit message/i })).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    await userEvent.click(within(openMenu('Megyek')).getByRole('menuitem', { name: /edit message/i }));
    const input = screen.getByRole('textbox', { name: 'Message' });
    expect(input).toHaveTextContent('Megyek');

    await userEvent.type(input, ' már{Enter}');

    expect(editMessage).toHaveBeenCalledWith(3, 'Megyek már');
    expect(await screen.findByText('Megyek már')).toBeInTheDocument();
    expect(screen.getByText('(edited)')).toBeInTheDocument();
  });

  it('edits the last own message with Arrow Up', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), '{ArrowUp}');

    expect(screen.getByText('Editing message')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveTextContent('Megyek');
  });

  it('deletes own messages after confirmation', async () => {
    vi.mocked(deleteMessage).mockResolvedValue(null);
    renderChat();
    await screen.findByText('Megyek');

    expect(within(openMenu('Gyere call')).queryByRole('menuitem', { name: /delete/i })).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    await userEvent.click(within(openMenu('Megyek')).getByRole('menuitem', { name: /delete message/i }));

    expect(deleteMessage).toHaveBeenCalledWith(3);
    expect(screen.queryByText('Megyek')).not.toBeInTheDocument();
  });

  // ── Message menu ───────────────────────────────────────────────────────

  it('opens the menu on right click with quick reactions first', async () => {
    renderChat();
    await screen.findByText('Gyere call');

    const menu = openMenu('Gyere call');

    const items = within(menu).getAllByRole('menuitem').map((item) => item.getAttribute('aria-label') ?? item.textContent.trim());
    expect(items).toEqual(['React with 😂', 'React with 👍', 'React with 😱', 'React with 🤔', 'Reply', 'Pin Message', 'Copy Text']);
    expect(within(menu).getAllByRole('menuitem')[0]).toHaveFocus();
  });

  it('opens the menu from the keyboard and the "More" button', async () => {
    renderChat();
    const item = (await screen.findByText('Gyere call')).closest('li');

    fireEvent.keyDown(item, { key: 'F10', shiftKey: true });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await userEvent.click(within(item).getByRole('button', { name: 'More actions' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('moves through the menu with the arrow keys', async () => {
    renderChat();
    await screen.findByText('Gyere call');
    const menu = openMenu('Gyere call');

    fireEvent.keyDown(menu, { key: 'ArrowRight' });
    expect(within(menu).getByRole('menuitem', { name: 'React with 👍' })).toHaveFocus();

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(within(menu).getByRole('menuitem', { name: /reply/i })).toHaveFocus();

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(within(menu).getByRole('menuitem', { name: /pin message/i })).toHaveFocus();
  });

  it('closes the menu on outside click', async () => {
    renderChat();
    await screen.findByText('Gyere call');
    openMenu('Gyere call');

    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('has no menu for system messages', async () => {
    vi.mocked(fetchMessages).mockResolvedValue([message(1, LEON, '', { type: 'joined' })]);
    renderChat();

    fireEvent.contextMenu(await screen.findByText('joined the group'));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('reacts from the quick reaction row and shows the reaction', async () => {
    vi.mocked(toggleReaction).mockResolvedValue(
      message(2, LEON, '<p>Gyere call</p>', { reactions: [{ emoji: '😂', count: 1, me: true, users: ['Santy'] }] }),
    );
    renderChat();
    await screen.findByText('Gyere call');

    await userEvent.click(within(openMenu('Gyere call')).getByRole('menuitem', { name: 'React with 😂' }));

    expect(toggleReaction).toHaveBeenCalledWith(2, '😂');
    const chip = await screen.findByRole('button', { name: /😂 1 reaction/ });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(fetchFrequentReactions).toHaveBeenCalledTimes(2);
  });

  it('toggles a reaction by clicking its chip', async () => {
    vi.mocked(fetchMessages).mockResolvedValue([
      message(1, LEON, '<p>Hi</p>', { reactions: [{ emoji: '❤️', count: 2, me: false, users: ['Leon', 'Ada'] }] }),
    ]);
    vi.mocked(toggleReaction).mockResolvedValue(message(1, LEON, '<p>Hi</p>', { reactions: [] }));
    renderChat();

    const chip = await screen.findByRole('button', { name: '❤️ 2 reactions (Leon, Ada)' });
    expect(chip).toHaveAttribute('title', 'Reacted by Leon, Ada');

    await userEvent.click(chip);

    expect(toggleReaction).toHaveBeenCalledWith(1, '❤️');
  });

  it('pins and unpins a message', async () => {
    vi.mocked(setMessagePinned).mockResolvedValue(message(2, LEON, '<p>Gyere call</p>', { pinned: true }));
    renderChat();
    await screen.findByText('Gyere call');

    await userEvent.click(within(openMenu('Gyere call')).getByRole('menuitem', { name: /pin message/i }));

    expect(setMessagePinned).toHaveBeenCalledWith(2, true);
    expect(await screen.findAllByText('📌 Pinned')).not.toHaveLength(0);
    expect(within(openMenu('Gyere call')).getByRole('menuitem', { name: /unpin message/i })).toBeInTheDocument();
  });

  it('copies the text with custom emoticons as :name:', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    vi.mocked(fetchMessages).mockResolvedValue([
      message(1, LEON, '<p>lol <img src="/api/files/2" alt=":trollface:" class="custom-emoticon"><br>next</p><p>second</p>'),
    ]);
    renderChat();
    await screen.findByText(/second/);

    await userEvent.click(within(openMenu('second')).getByRole('menuitem', { name: /copy text/i }));

    expect(writeText).toHaveBeenCalledWith('lol :trollface:\nnext\n\nsecond');
    expect(await screen.findByText('Copied to clipboard.')).toBeInTheDocument();
  });

  it('refreshes a message when someone reacts or pins it', async () => {
    vi.mocked(fetchMessage).mockResolvedValue(
      message(2, LEON, '<p>Gyere call</p>', { reactions: [{ emoji: '🔥', count: 1, me: false, users: ['Leon'] }] }),
    );
    const { realtime } = renderChat();
    await screen.findByText('Gyere call');

    act(() => realtime.bus.emit('reaction.toggle', { message_id: 2, group_id: 5, emoji: '🔥' }));
    expect(await screen.findByRole('button', { name: /🔥 1 reaction/ })).toBeInTheDocument();

    act(() => realtime.bus.emit('message.pinned', { id: 2, group_id: 5, pinned: true }));
    expect(fetchMessage).toHaveBeenCalledTimes(2);
  });

  it('shows a send error and keeps the text', async () => {
    vi.mocked(sendMessage).mockRejectedValue(new ApiError(500, null));
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'lost?{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send/i);
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveTextContent('lost?');
  });

  it('sends a throttled typing notification', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'abc');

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

  // The member list row of a member (avatar + name)
  const memberRow = (name) =>
    within(screen.getByRole('complementary', { name: 'Members' })).getByText(name).closest('li');

  it('shows "…" in the member list for members who are typing', async () => {
    const { realtime } = renderChat();
    await screen.findByText('Megyek');
    expect(within(memberRow('Leon')).queryByLabelText('typing')).not.toBeInTheDocument();

    act(() => realtime.bus.emit('message.typing', { group_id: 5, user_id: 2, user_name: 'Leon' }));

    expect(within(memberRow('Leon')).getByLabelText('typing')).toBeInTheDocument();
    expect(within(memberRow('Santy')).queryByLabelText('typing')).not.toBeInTheDocument();
  });

  it('shows my own typing in the member list but not in the typing line', async () => {
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'hi');

    expect(within(memberRow('Santy')).getByLabelText('typing')).toBeInTheDocument();
    expect(screen.queryByText(/is typing/)).not.toBeInTheDocument();
  });

  it('removes my typing dots when the message is sent', async () => {
    vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>hi</p>'));
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'hi{Enter}');

    await screen.findByText('hi');
    expect(within(memberRow('Santy')).queryByLabelText('typing')).not.toBeInTheDocument();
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
    // Each member row (avatar + name) sits on its nameplate
    plates.forEach((plate) => expect(plate.querySelector('.avatar')).not.toBeNull());
  });

  it('shows an error when the conversation cannot be loaded', async () => {
    vi.mocked(fetchGroup).mockRejectedValue(new ApiError(404, null));
    renderChat();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i);
  });

  describe('attachments', () => {
    const uploaded = (id, name) => ({ id, name, ext: name.split('.').pop(), kind: 'file', size: 10, url: `/api/files/${id}` });

    it('attaches files with the paperclip and sends them without text', async () => {
      let finish;
      vi.mocked(uploadAttachment).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
      vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '', { files: [uploaded(9, 'report.pdf')] }));
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.upload(screen.getByTestId('attachment-input'), new File(['pdf'], 'report.pdf'));

      const tray = screen.getByRole('list', { name: 'Attachments' });
      expect(within(tray).getByText('report.pdf')).toBeInTheDocument();
      expect(within(tray).getByRole('progressbar', { name: 'Uploading report.pdf' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();

      await act(async () => finish(uploaded(9, 'report.pdf')));
      await userEvent.click(screen.getByRole('button', { name: 'Send message' }));

      expect(sendMessage).toHaveBeenCalledWith(5, '', undefined, [9], null);
      expect(screen.queryByRole('list', { name: 'Attachments' })).not.toBeInTheDocument();
      expect(await screen.findByRole('link', { name: 'report.pdf' })).toBeInTheDocument();
    });

    it('attaches pasted screenshots', async () => {
      vi.mocked(uploadAttachment).mockResolvedValue(uploaded(10, 'pasted.png'));
      renderChat();
      await screen.findByText('Megyek');

      fireEvent.paste(screen.getByRole('textbox', { name: 'Message' }), {
        clipboardData: { files: [new File(['png'], 'image.png', { type: 'image/png' })], getData: () => '' },
      });

      expect(await screen.findByRole('list', { name: 'Attachments' })).toBeInTheDocument();
      expect(uploadAttachment).toHaveBeenCalledWith(expect.objectContaining({ name: expect.stringMatching(/^pasted-/) }), expect.any(Object));
    });

    it('attaches files dropped on the conversation', async () => {
      vi.mocked(uploadAttachment).mockResolvedValue(uploaded(11, 'notes.txt'));
      renderChat();
      await screen.findByText('Megyek');
      const chat = screen.getByRole('main');
      const dataTransfer = { types: ['Files'], files: [new File(['hi'], 'notes.txt')] };

      fireEvent.dragEnter(chat, { dataTransfer });
      expect(screen.getByText('Drop files to send them')).toBeInTheDocument();
      fireEvent.drop(chat, { dataTransfer });

      expect(screen.queryByText('Drop files to send them')).not.toBeInTheDocument();
      expect(within(screen.getByRole('list', { name: 'Attachments' })).getByText('notes.txt')).toBeInTheDocument();
    });

    it('deletes an attachment of my message after confirming', async () => {
      vi.mocked(fetchMessages).mockResolvedValue([message(3, SANTY, '<p>Megyek</p>', { files: [uploaded(9, 'report.pdf')] })]);
      vi.mocked(deleteAttachment).mockResolvedValue(null);
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Delete report.pdf' }));

      expect(window.confirm).toHaveBeenCalledWith('Delete report.pdf?');
      expect(deleteAttachment).toHaveBeenCalledWith(3, 9);
    });

    it("can't delete attachments of others", async () => {
      vi.mocked(fetchMessages).mockResolvedValue([message(1, LEON, '<p>Awwww Yeah</p>', { files: [uploaded(9, 'report.pdf')] })]);
      renderChat();
      await screen.findByText('Awwww Yeah');

      expect(screen.queryByRole('button', { name: 'Delete report.pdf' })).not.toBeInTheDocument();
    });
  });

  it('opens the Files window from the header', async () => {
    vi.mocked(fetchGroupFiles).mockResolvedValue({
      files: [{ id: 9, cursor: 1, name: 'report.pdf', ext: 'pdf', size: 10, url: '/api/files/9', uploaded_at: '2026-12-05T10:00:00Z', uploader: { id: 2, name: 'Leon' } }],
      has_more: false,
      extensions: ['pdf'],
      uploaders: [{ id: 2, name: 'Leon' }],
    });
    renderChat();
    await screen.findByText('Megyek');

    await userEvent.click(screen.getByRole('button', { name: 'Files' }));

    const dialog = screen.getByRole('dialog', { name: /files/i });
    expect(await within(dialog).findByRole('link', { name: 'report.pdf' })).toBeInTheDocument();
    expect(fetchGroupFiles).toHaveBeenCalledWith(5, { q: '', ext: [], uploader_id: '', from: '', to: '', sort: 'date', direction: 'desc' });

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('GIFs', () => {
    const GIF = {
      id: '77', title: 'Party cat', url: 'https://static.klipy.com/77/hd', preview_url: 'https://static.klipy.com/77/sm',
      poster_url: 'https://static.klipy.com/77/p', width: 400, height: 300,
    };

    beforeEach(() => {
      resetGifFavorites();
      vi.mocked(fetchGifCategories).mockResolvedValue({ categories: [] });
      vi.mocked(fetchTrendingGifs).mockResolvedValue({ items: [], has_next: false });
      vi.mocked(fetchFavoriteGifs).mockResolvedValue({ items: [] });
      vi.mocked(searchGifs).mockResolvedValue({ items: [GIF], has_next: false });
    });

    it('sends a GIF from the picker as its own message and keeps the typed text', async () => {
      vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '', { gif: GIF }));
      renderChat();
      await screen.findByText('Megyek');
      await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'draft');

      await userEvent.click(screen.getByRole('button', { name: 'GIF' }));
      expect(screen.getByRole('tab', { name: 'GIFs' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.type(screen.getByRole('searchbox', { name: 'Search GIFs' }), 'party');
      await userEvent.click(await screen.findByRole('button', { name: 'Send Party cat' }));

      expect(sendMessage).toHaveBeenCalledWith(5, '', undefined, [], GIF);
      expect(screen.queryByRole('dialog', { name: 'Expression picker' })).not.toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Message' })).toHaveTextContent('draft');
      expect(await screen.findByLabelText('Party cat', { selector: 'video' })).toHaveAttribute('src', GIF.url);
    });

    it('the emoji button opens the same picker on the Emoji tab', async () => {
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Emoji' }));

      expect(screen.getByRole('tab', { name: 'Emoji' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.click(screen.getByRole('button', { name: 'GIF' }));
      expect(screen.getByRole('tab', { name: 'GIFs' })).toHaveAttribute('aria-selected', 'true');
    });

    it('stars a GIF in a message', async () => {
      vi.mocked(fetchMessages).mockResolvedValue([message(1, LEON, '', { gif: GIF })]);
      const { addFavoriteGif } = await import('../../../src/api/gifs');
      vi.mocked(addFavoriteGif).mockResolvedValue(null);
      renderChat();

      await userEvent.click(await screen.findByRole('button', { name: 'Add Party cat to favourites' }));

      expect(addFavoriteGif).toHaveBeenCalledWith(GIF);
      expect(screen.getByRole('button', { name: 'Remove Party cat from favourites' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('has no GIF button while editing a message', async () => {
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('textbox', { name: 'Message' }));
      await userEvent.keyboard('{ArrowUp}');

      expect(await screen.findByText('Editing message')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'GIF' })).not.toBeInTheDocument();
    });
  });

  describe('search', () => {
    const hit = (id, author, html, extra) => message(id, author, html, extra);

    it('searches the conversation and shows the hits in place of the members', async () => {
      vi.mocked(searchMessages).mockResolvedValue({ messages: [hit(40, LEON, '<p>Szép képek</p>', { files: [{ id: 1, name: 'a.png' }] })], total: 1, has_more: false });
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.type(screen.getByRole('combobox', { name: 'Search messages' }), 'from:leo{Enter}kepek{Enter}');

      expect(searchMessages).toHaveBeenCalledWith(5, { from: 2, q: 'kepek', sort: 'newest' });
      const panel = await screen.findByRole('complementary', { name: 'Search results' });
      expect(within(panel).getByRole('heading', { name: '1 Result' })).toBeInTheDocument();
      expect(within(panel).getByText('képek', { selector: 'mark' })).toBeInTheDocument();
      expect(within(panel).getByText('📎 a.png')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: /members/i })).not.toBeInTheDocument();

      await userEvent.click(within(panel).getByRole('button', { name: 'Close search' }));
      expect(screen.queryByRole('complementary', { name: 'Search results' })).not.toBeInTheDocument();
    });

    it('explains a filter it cannot use', async () => {
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.type(screen.getByRole('combobox', { name: 'Search messages' }), 'before:soon {Enter}');

      expect(within(screen.getByRole('complementary', { name: 'Search results' })).getByRole('alert')).toHaveTextContent('needs a date');
      expect(searchMessages).not.toHaveBeenCalled();
    });

    it('jumps to an older message, loads newer ones and goes back to the present', async () => {
      vi.mocked(searchMessages).mockResolvedValue({ messages: [hit(20, LEON, '<p>old one</p>')], total: 1, has_more: false });
      vi.mocked(fetchMessagesAround).mockResolvedValue(
        Array.from({ length: 31 }, (_, index) => message(5 + index, LEON, `<p>${5 + index === 20 ? 'old one' : `m${5 + index}`}</p>`)),
      );
      vi.mocked(fetchNewerMessages).mockResolvedValue([message(36, LEON, '<p>m36</p>')]);
      // jsdom has no layout, so the list asks for older messages at once: there are none here
      const latest = [message(1, LEON, '<p>Awwww Yeah</p>'), message(2, LEON, '<p>Gyere call</p>'), message(3, SANTY, '<p>Megyek</p>')];
      vi.mocked(fetchMessages).mockImplementation(async (groupId, before) => (before ? [] : latest));
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.type(screen.getByRole('combobox', { name: 'Search messages' }), 'old{Enter}');
      await userEvent.click(await screen.findByRole('button', { name: 'Jump to the message of Leon' }));

      expect(fetchMessagesAround).toHaveBeenCalledWith(5, 20);
      const log = screen.getByRole('log', { name: 'Messages' });
      expect(await within(log).findByText('old one')).toBeInTheDocument();
      expect(within(log).getByText('old one').closest('li')).toHaveClass('message--jump-target');
      expect(within(log).queryByText('Megyek')).not.toBeInTheDocument();
      expect(screen.getByText("You're viewing older messages")).toBeInTheDocument();

      // "Jump to present" goes back to the latest messages
      await userEvent.click(screen.getByRole('button', { name: 'Jump to present' }));
      expect(await within(log).findByText('Megyek')).toBeInTheDocument();
      expect(screen.queryByText("You're viewing older messages")).not.toBeInTheDocument();

      // Jump again; scrolling to the bottom of the older part loads the newer ones
      await userEvent.click(screen.getByRole('button', { name: 'Jump to the message of Leon' }));
      await within(log).findByText('m35');
      fireEvent.scroll(log);
      await within(log).findByText('m36');
      expect(fetchNewerMessages).toHaveBeenCalledWith(5, 35);
      // That was the last page: we are at the present again
      expect(screen.queryByText("You're viewing older messages")).not.toBeInTheDocument();
    });

    it('tells when the message is gone', async () => {
      vi.mocked(searchMessages).mockResolvedValue({ messages: [hit(20, LEON, '<p>gone</p>')], total: 1, has_more: false });
      vi.mocked(fetchMessagesAround).mockResolvedValue([message(19, LEON, '<p>x</p>')]);
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.type(screen.getByRole('combobox', { name: 'Search messages' }), 'gone{Enter}');
      await userEvent.click(await screen.findByRole('button', { name: 'Jump to the message of Leon' }));

      expect(await screen.findByText('This message is no longer available.')).toBeInTheDocument();
    });

    it('a hit that is already loaded just scrolls there', async () => {
      vi.mocked(searchMessages).mockResolvedValue({ messages: [hit(2, LEON, '<p>Gyere call</p>')], total: 1, has_more: false });
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.type(screen.getByRole('combobox', { name: 'Search messages' }), 'call{Enter}');
      await userEvent.click(await screen.findByRole('button', { name: 'Jump to the message of Leon' }));

      expect(fetchMessagesAround).not.toHaveBeenCalled();
      expect(within(screen.getByRole('log')).getByText('Gyere call').closest('li')).toHaveClass('message--jump-target');
    });
  });

  describe('pinned messages', () => {
    const pinned = (id, author, html, extra = {}) =>
      message(id, author, html, { pinned: true, pinned_by: { id: 1, name: 'Santy' }, pinned_at: '2026-12-05T10:00:00Z', ...extra });

    it('lists the pinned messages with who pinned them', async () => {
      vi.mocked(fetchPinnedMessages).mockResolvedValue([pinned(2, LEON, '<p>Gyere call</p>'), pinned(9, LEON, '', { files: [{ id: 1, name: 'plan.pdf' }] })]);
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Pinned messages' }));

      const popover = screen.getByRole('dialog', { name: 'Pinned messages' });
      expect(fetchPinnedMessages).toHaveBeenCalledWith(5);
      expect(await within(popover).findByText('Gyere call')).toBeInTheDocument();
      expect(within(popover).getByText('📎 plan.pdf')).toBeInTheDocument();
      expect(within(popover).getAllByText(/Pinned by Santy/)).toHaveLength(2);
      expect(screen.getByRole('button', { name: 'Pinned messages' })).toHaveAttribute('aria-expanded', 'true');

      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('dialog', { name: 'Pinned messages' })).not.toBeInTheDocument();
    });

    it('jumps to a pinned message and closes', async () => {
      vi.mocked(fetchPinnedMessages).mockResolvedValue([pinned(2, LEON, '<p>Gyere call</p>')]);
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Pinned messages' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Jump to the message of Leon' }));

      expect(screen.queryByRole('dialog', { name: 'Pinned messages' })).not.toBeInTheDocument();
      expect(within(screen.getByRole('log')).getByText('Gyere call').closest('li')).toHaveClass('message--jump-target');
    });

    it('unpins after confirming', async () => {
      vi.mocked(fetchPinnedMessages).mockResolvedValue([pinned(2, LEON, '<p>Gyere call</p>')]);
      vi.mocked(setMessagePinned).mockResolvedValue(message(2, LEON, '<p>Gyere call</p>'));
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Pinned messages' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Unpin the message of Leon' }));

      expect(window.confirm).toHaveBeenCalledWith('Unpin this message?');
      expect(setMessagePinned).toHaveBeenCalledWith(2, false);
      expect(await screen.findByText('This conversation has no pinned messages yet.')).toBeInTheDocument();
    });

    it('does nothing when unpinning is cancelled', async () => {
      vi.mocked(fetchPinnedMessages).mockResolvedValue([pinned(2, LEON, '<p>Gyere call</p>')]);
      window.confirm.mockReturnValue(false);
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Pinned messages' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Unpin the message of Leon' }));

      expect(setMessagePinned).not.toHaveBeenCalled();
    });

    it('refreshes while open when someone pins a message', async () => {
      vi.mocked(fetchPinnedMessages).mockResolvedValueOnce([]).mockResolvedValueOnce([pinned(1, LEON, '<p>Awwww Yeah</p>')]);
      const { realtime } = renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Pinned messages' }));
      expect(await screen.findByText('This conversation has no pinned messages yet.')).toBeInTheDocument();

      act(() => realtime.bus.emit('message.pinned', { id: 1, group_id: 5, pinned: true }));

      const popover = screen.getByRole('dialog', { name: 'Pinned messages' });
      expect(await within(popover).findByText('Awwww Yeah')).toBeInTheDocument();
    });
  });

  describe('group management', () => {
    it('opens the group settings from the header', async () => {
      renderChat();
      await screen.findByText('Megyek');

      await userEvent.click(screen.getByRole('button', { name: 'Group settings' }));

      expect(screen.getByRole('dialog', { name: /Group settings — Sörösdisznaj/ })).toBeInTheDocument();
    });

    it('goes home with a notice when I am removed from the group', async () => {
      const { realtime } = renderChat();
      await screen.findByText('Megyek');

      act(() => realtime.bus.emit('group.removed', { group_id: 5 }));

      expect(await screen.findByText('route:/')).toBeInTheDocument();
    });

    it('refreshes the group when it changes', async () => {
      const { realtime } = renderChat();
      await screen.findByText('Megyek');
      vi.mocked(fetchGroup).mockResolvedValue({ ...GROUP, name: 'Renamed', name_html: 'Renamed' });

      act(() => realtime.bus.emit('group.updated', { group_id: 5 }));

      expect(await screen.findByRole('heading', { name: 'Renamed' })).toBeInTheDocument();
    });
  });

  describe('mentions', () => {
    it("shows mention chips with current names and highlights messages that mention me", async () => {
      vi.mocked(fetchMessages).mockResolvedValue([
        message(1, LEON, '<p>hey <span class="mention" data-mention="user" data-user-id="1">@OldName</span></p>', { mentions_me: true }),
        message(2, LEON, '<p>to <span class="mention" data-mention="user" data-user-id="2">@x</span></p>'),
      ]);
      renderChat();

      const mine = await screen.findByText('@Santy');
      expect(mine).toHaveClass('mention', 'is-me');
      expect(mine.closest('li')).toHaveClass('message--mentions-me');
      expect(screen.getByText('@Leon').closest('li')).not.toHaveClass('message--mentions-me');
    });

    it('mentions a member from the composer', async () => {
      vi.mocked(sendMessage).mockResolvedValue(message(4, SANTY, '<p>x</p>'));
      renderChat();
      await screen.findByText('Megyek');
      const input = screen.getByRole('textbox', { name: 'Message' });

      await userEvent.type(input, 'hi @le');
      const list = screen.getByRole('listbox', { name: 'Mention suggestions' });
      expect(within(list).getAllByRole('option')[0]).toHaveTextContent('Leon');
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{Enter}');

      expect(sendMessage).toHaveBeenCalledWith(5, 'hi <span class="mention" data-mention="user" data-user-id="2">@Leon</span>', undefined, [], null);
    });
  });
});
