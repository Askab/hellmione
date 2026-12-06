import { describe, expect, it } from 'vitest';
import { conversationReducer, firstUnreadId, HALF_PAGE, initialConversation, PAGE_SIZE, typingText } from '../../../src/features/chat/conversationReducer';

const msg = (id, authorId = 1) => ({ id, author: { id: authorId, name: `User ${authorId}` }, type: 'message' });
const page = (from, count) => Array.from({ length: count }, (_, i) => msg(from + i));

describe('conversationReducer', () => {
  it('loads a group and knows whether older messages exist', () => {
    const full = conversationReducer(initialConversation, { type: 'loaded', group: { id: 1 }, messages: page(1, PAGE_SIZE) });
    expect(full.status).toBe('ready');
    expect(full.hasMore).toBe(true);

    const partial = conversationReducer(initialConversation, { type: 'loaded', group: { id: 1 }, messages: page(1, 3) });
    expect(partial.hasMore).toBe(false);
  });

  it('prepends older messages in id order without duplicates', () => {
    let state = conversationReducer(initialConversation, { type: 'loaded', group: {}, messages: [msg(10), msg(11)] });
    state = conversationReducer(state, { type: 'olderRequested' });
    expect(state.loadingOlder).toBe(true);

    state = conversationReducer(state, { type: 'olderLoaded', messages: [msg(8), msg(9), msg(10)] });

    expect(state.messages.map((m) => m.id)).toEqual([8, 9, 10, 11]);
    expect(state.loadingOlder).toBe(false);
    expect(state.hasMore).toBe(false);
  });

  it('upserts messages by id (realtime + HTTP response race)', () => {
    let state = conversationReducer(initialConversation, { type: 'loaded', group: {}, messages: [msg(1)] });
    state = conversationReducer(state, { type: 'upserted', message: { ...msg(2), html: 'a' } });
    state = conversationReducer(state, { type: 'upserted', message: { ...msg(2), html: 'b' } });

    expect(state.messages).toHaveLength(2);
    expect(state.messages[1].html).toBe('b');
  });

  it('removes messages', () => {
    let state = conversationReducer(initialConversation, { type: 'loaded', group: {}, messages: [msg(1), msg(2)] });
    state = conversationReducer(state, { type: 'removed', id: 1 });

    expect(state.messages.map((m) => m.id)).toEqual([2]);
  });

  it('tracks and expires typing users; a message ends the indicator', () => {
    let state = conversationReducer(initialConversation, { type: 'typing', userId: 2, name: 'Leon', until: 1000 });
    state = conversationReducer(state, { type: 'typing', userId: 3, name: 'Ada', until: 5000 });

    state = conversationReducer(state, { type: 'typingExpired', now: 2000 });
    expect(Object.keys(state.typing)).toEqual(['3']);

    state = conversationReducer({ ...state, status: 'ready' }, { type: 'upserted', message: msg(9, 3) });
    expect(state.typing).toEqual({});
  });

  it('updates a member status', () => {
    let state = conversationReducer(initialConversation, {
      type: 'loaded',
      group: { members: [{ id: 1, status_id: 7 }, { id: 2, status_id: 1 }] },
      messages: [],
    });
    state = conversationReducer(state, { type: 'memberStatus', userId: 1, statusId: 1 });

    expect(state.group.members[0].status_id).toBe(1);
    expect(state.group.members[1].status_id).toBe(1);
  });
});

describe('typingText', () => {
  it('describes who is typing', () => {
    expect(typingText({})).toBe('');
    expect(typingText({ 1: { name: 'Leon' } })).toBe('Leon is typing…');
    expect(typingText({ 1: { name: 'Leon' }, 2: { name: 'Ada' } })).toBe('Leon and Ada are typing…');
    expect(typingText({ 1: { name: 'A' }, 2: { name: 'B' }, 3: { name: 'C' } })).toBe('Several people are typing…');
  });

  it('leaves out the current user', () => {
    expect(typingText({ 1: { name: 'Me' } }, 1)).toBe('');
    expect(typingText({ 1: { name: 'Me' }, 2: { name: 'Leon' } }, 1)).toBe('Leon is typing…');
  });

  describe('jumps (search)', () => {
    const msg = (id) => ({ id, type: 'message', author: { id: 1 } });
    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => msg(from + index));
    const ready = conversationReducer(initialConversation, { type: 'loaded', group: {}, messages: range(100, 129) });

    it('loads the page around a message and remembers what is beyond it', () => {
      const state = conversationReducer(ready, { type: 'jumped', id: 50, messages: range(50 - HALF_PAGE, 50 + HALF_PAGE) });

      expect(state.messages.map((message) => message.id).at(0)).toBe(50 - HALF_PAGE);
      expect(state).toMatchObject({ hasMore: true, hasNewer: true, jump: { id: 50 } });

      // Near the start / end of the conversation
      expect(conversationReducer(ready, { type: 'jumped', id: 3, messages: range(1, 3 + HALF_PAGE) })).toMatchObject({ hasMore: false, hasNewer: true });
      expect(conversationReducer(ready, { type: 'jumped', id: 129, messages: range(129 - HALF_PAGE, 129) })).toMatchObject({ hasNewer: false });
    });

    it('a jump to a loaded message only scrolls, with a new nonce each time', () => {
      const first = conversationReducer(ready, { type: 'jumpedLocal', id: 110 });
      const second = conversationReducer(first, { type: 'jumpedLocal', id: 110 });

      expect(first.messages).toBe(ready.messages);
      expect(second.jump.nonce).not.toBe(first.jump.nonce);
    });

    it('while viewing older messages new ones wait, edits of loaded ones apply', () => {
      const older = conversationReducer(ready, { type: 'jumped', id: 50, messages: range(35, 65) });

      const withNew = conversationReducer(older, { type: 'upserted', message: msg(200) });
      expect(withNew.messages.some((message) => message.id === 200)).toBe(false);

      const edited = conversationReducer(older, { type: 'upserted', message: { ...msg(50), html: 'edited' } });
      expect(edited.messages.find((message) => message.id === 50).html).toBe('edited');
    });

    it('loads newer pages, then the present again', () => {
      const older = conversationReducer(ready, { type: 'jumped', id: 50, messages: range(35, 65) });

      const requested = conversationReducer(older, { type: 'newerRequested' });
      expect(requested.loadingNewer).toBe(true);
      const more = conversationReducer(requested, { type: 'newerLoaded', messages: range(66, 66 + PAGE_SIZE - 1) });
      expect(more).toMatchObject({ loadingNewer: false, hasNewer: true });
      const last = conversationReducer(more, { type: 'newerLoaded', messages: range(96, 99) });
      expect(last.hasNewer).toBe(false);

      const present = conversationReducer(older, { type: 'presentLoaded', messages: range(170, 199) });
      expect(present).toMatchObject({ hasNewer: false, hasMore: true, jump: { id: null } });
      expect(present.messages.at(-1).id).toBe(199);
    });
  });

  it('ignores updates of older messages that are not loaded', () => {
    const ready = conversationReducer(initialConversation, { type: 'loaded', group: {}, messages: page(100, 30) });

    const pinnedOld = conversationReducer(ready, { type: 'upserted', message: { ...msg(5), pinned: true } });

    expect(pinnedOld.messages.some((message) => message.id === 5)).toBe(false);
    expect(conversationReducer(ready, { type: 'upserted', message: msg(200) }).messages.at(-1).id).toBe(200);
  });
});

describe('firstUnreadId', () => {
  const at = (id, authorId, minute) => ({ ...msg(id, authorId), created_at: `2026-06-27T21:${String(minute).padStart(2, '0')}:00Z` });
  const messages = [at(1, 2, 1), at(2, 1, 2), at(3, 2, 3), at(4, 2, 4)];
  const find = (extra) => firstUnreadId({ messages, meId: 1, hasMore: false, ...extra });

  it("is the first message of someone else after my last read", () => {
    expect(find({ unreadSince: '2026-06-27T21:01:30Z' })).toBe(3);
  });

  it('is null when everything is read or nothing was ever read', () => {
    expect(find({ unreadSince: '2026-06-27T21:30:00Z' })).toBeNull();
    expect(find({ unreadSince: null })).toBeNull();
  });

  it('is null when the line would be above the loaded messages', () => {
    expect(find({ unreadSince: '2026-06-27T20:00:00Z', hasMore: true })).toBeNull();
    expect(find({ unreadSince: '2026-06-27T20:00:00Z', hasMore: false })).toBe(1);
  });
});

describe('conversationReducer unread line', () => {
  const loaded = () =>
    conversationReducer(initialConversation, { type: 'loaded', group: { last_read_at: '2026-01-01T00:00:00Z' }, messages: [msg(1, 2)], meId: 1 });

  it('remembers my last read and me on load', () => {
    expect(loaded()).toMatchObject({ unreadSince: '2026-01-01T00:00:00Z', meId: 1 });
  });

  it('keeps the line for messages of others and updates, drops it when I send', () => {
    let state = conversationReducer(loaded(), { type: 'upserted', message: msg(2, 2) });
    expect(state.unreadSince).not.toBeNull();
    state = conversationReducer(state, { type: 'upserted', message: { ...msg(1, 2), pinned: true } });
    expect(state.unreadSince).not.toBeNull();

    state = conversationReducer(state, { type: 'upserted', message: msg(3, 1) });
    expect(state.unreadSince).toBeNull();
  });
});
