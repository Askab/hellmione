import { describe, expect, it } from 'vitest';
import { conversationReducer, initialConversation, PAGE_SIZE, typingText } from '../../../src/features/chat/conversationReducer';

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
});
