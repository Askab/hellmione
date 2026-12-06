import { useCallback, useEffect, useReducer, useRef } from 'react';
import * as chatApi from '../../api/chat';
import { useAuth } from '../../auth/useAuth';
import { useRealtimeEvent } from '../../realtime/useRealtimeEvent';
import { conversationReducer, initialConversation } from './conversationReducer';

const TYPING_VISIBLE_MS = 5000;
const TYPING_SEND_INTERVAL_MS = 3000;

// Loads a group with its messages and keeps them live via realtime events.
export function useConversation(groupId) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(conversationReducer, initialConversation);
  const lastTypingSent = useRef(0);
  const meId = user?.id ?? null;

  useEffect(() => {
    let cancelled = false;

    Promise.all([chatApi.fetchGroup(groupId), chatApi.fetchMessages(groupId)])
      .then(([group, messages]) => {
        if (cancelled) return;
        dispatch({ type: 'loaded', group, messages, meId });
        chatApi.markGroupRead(groupId).catch(() => {});
      })
      .catch(() => {
        if (!cancelled) dispatch({ type: 'failed' });
      });

    return () => {
      cancelled = true;
    };
  }, [groupId, meId]);

  // Expire typing indicators
  useEffect(() => {
    const timer = setInterval(() => dispatch({ type: 'typingExpired', now: Date.now() }), 1000);
    return () => clearInterval(timer);
  }, []);

  const isThisGroup = (data) => Number(data?.group_id) === Number(groupId);

  // Events carry the legacy model; fetch our own representation by id
  const refresh = useCallback((id) => {
    chatApi
      .fetchMessage(id)
      .then((message) => dispatch({ type: 'upserted', message }))
      .catch(() => {});
  }, []);

  useRealtimeEvent('message.new', (data) => {
    if (!isThisGroup(data)) return;
    refresh(data.id);
    if (document.visibilityState === 'visible') chatApi.markGroupRead(groupId).catch(() => {});
  });

  useRealtimeEvent('message.edited', (data) => {
    if (isThisGroup(data)) refresh(data.id);
  });

  useRealtimeEvent('reaction.toggle', (data) => {
    if (isThisGroup(data)) refresh(data.message_id);
  });

  useRealtimeEvent('message.pinned', (data) => {
    if (isThisGroup(data)) refresh(data.id);
  });

  useRealtimeEvent('message.deleted', (data) => {
    if (isThisGroup(data)) dispatch({ type: 'removed', id: data.id });
  });

  useRealtimeEvent('message.typing', (data) => {
    if (!isThisGroup(data) || !data.user_id || data.user_id === user?.id) return;
    dispatch({ type: 'typing', userId: data.user_id, name: data.user_name, until: Date.now() + TYPING_VISIBLE_MS });
  });

  // Name, picture or members changed
  useRealtimeEvent('group.updated', (data) => {
    if (!isThisGroup(data)) return;
    chatApi
      .fetchGroup(groupId)
      .then((group) => dispatch({ type: 'groupUpdated', group }))
      .catch(() => {});
  });

  // I was removed from it (or left in another tab)
  useRealtimeEvent('group.removed', (data) => {
    if (isThisGroup(data)) dispatch({ type: 'removedFromGroup' });
  });

  useRealtimeEvent('user.statusUpdated', (data) => {
    dispatch({ type: 'memberStatus', userId: data.user_id, statusId: data.status_id });
  });

  const loadOlder = useCallback(async () => {
    const oldest = state.messages[0];
    if (!oldest || state.loadingOlder || !state.hasMore) return;

    dispatch({ type: 'olderRequested' });
    try {
      dispatch({ type: 'olderLoaded', messages: await chatApi.fetchMessages(groupId, oldest.id) });
    } catch {
      dispatch({ type: 'olderFailed' });
    }
  }, [groupId, state.messages, state.loadingOlder, state.hasMore]);

  const loadNewer = useCallback(async () => {
    const newest = state.messages.at(-1);
    if (!newest || state.loadingNewer || !state.hasNewer) return;

    dispatch({ type: 'newerRequested' });
    try {
      dispatch({ type: 'newerLoaded', messages: await chatApi.fetchNewerMessages(groupId, newest.id) });
    } catch {
      dispatch({ type: 'newerFailed' });
    }
  }, [groupId, state.messages, state.loadingNewer, state.hasNewer]);

  // Scroll to a message (from search): loads the page around it unless it is already loaded.
  // Resolves false when the message can't be shown (deleted, or before my deleted history).
  const jumpTo = useCallback(
    async (id) => {
      if (state.messages.some((message) => message.id === id)) {
        dispatch({ type: 'jumpedLocal', id });
        return true;
      }
      const messages = await chatApi.fetchMessagesAround(groupId, id);
      if (!messages.some((message) => message.id === id)) return false;
      dispatch({ type: 'jumped', id, messages });
      return true;
    },
    [groupId, state.messages],
  );

  const jumpToPresent = useCallback(async () => {
    dispatch({ type: 'presentLoaded', messages: await chatApi.fetchMessages(groupId) });
  }, [groupId]);

  const send = useCallback(
    async (html, replyToId, fileIds = [], gif = null) => {
      const message = await chatApi.sendMessage(groupId, html, replyToId, fileIds, gif);
      // Sent while viewing older messages: go to the present, where it is
      if (state.hasNewer) await jumpToPresent().catch(() => {});
      else dispatch({ type: 'upserted', message });
      lastTypingSent.current = 0;
      return message;
    },
    [groupId, state.hasNewer, jumpToPresent],
  );

  const edit = useCallback(async (id, html) => {
    dispatch({ type: 'upserted', message: await chatApi.editMessage(id, html) });
  }, []);

  const remove = useCallback(async (id) => {
    await chatApi.deleteMessage(id);
    dispatch({ type: 'removed', id });
  }, []);

  const react = useCallback(async (id, emoji) => {
    dispatch({ type: 'upserted', message: await chatApi.toggleReaction(id, emoji) });
  }, []);

  const setPinned = useCallback(async (id, pinned) => {
    dispatch({ type: 'upserted', message: await chatApi.setMessagePinned(id, pinned) });
  }, []);

  // Throttled "typing" broadcast while the user writes
  const notifyTyping = useCallback(() => {
    const now = Date.now();
    // Show my own typing right away (member list); the broadcast below is throttled
    if (user) dispatch({ type: 'typing', userId: user.id, name: user.name, until: now + TYPING_VISIBLE_MS });
    if (now - lastTypingSent.current < TYPING_SEND_INTERVAL_MS) return;
    lastTypingSent.current = now;
    chatApi.sendTyping(groupId).catch(() => {});
  }, [groupId, user]);

  return { ...state, loadOlder, loadNewer, jumpTo, jumpToPresent, send, edit, remove, react, setPinned, notifyTyping };
}
