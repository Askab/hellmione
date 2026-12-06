// State of the open conversation. Pure, so it can be tested without React.

export const PAGE_SIZE = 30;
// A jump loads the target, up to HALF_PAGE older messages before it and HALF_PAGE newer ones
export const HALF_PAGE = PAGE_SIZE / 2;

let jumpCounter = 0;

export const initialConversation = {
  status: 'loading', // loading | ready | error
  group: null,
  messages: [], // oldest first, unique by id
  hasMore: false, // older messages to load (scrolling up)
  loadingOlder: false,
  hasNewer: false, // after a jump: newer messages to load (scrolling down); new ones aren't added
  loadingNewer: false,
  jump: null, // { id (null: the bottom), nonce } – where the list should scroll
  typing: {}, // userId -> { name, until }
  meId: null,
  unreadSince: null, // my last_read_at when the conversation was opened ("New messages" line)
};

function sortById(messages) {
  return [...messages].sort((a, b) => a.id - b.id);
}

// Insert or replace messages by id (realtime events can arrive before/after the HTTP response)
function upsert(messages, incoming) {
  const byId = new Map(messages.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));
  return sortById([...byId.values()]);
}

export function conversationReducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return {
        ...initialConversation,
        status: 'ready',
        group: action.group,
        messages: sortById(action.messages),
        hasMore: action.messages.length >= PAGE_SIZE,
        meId: action.meId ?? null,
        unreadSince: action.group?.last_read_at ?? null,
      };

    // The page around a message (from search)
    case 'jumped': {
      const messages = sortById(action.messages);
      const older = messages.filter((message) => message.id <= action.id).length;
      const newer = messages.length - older;
      return {
        ...state,
        messages,
        hasMore: older > HALF_PAGE,
        hasNewer: newer >= HALF_PAGE,
        loadingOlder: false,
        loadingNewer: false,
        jump: { id: action.id, nonce: ++jumpCounter },
      };
    }

    // The target is already loaded: just scroll to it
    case 'jumpedLocal':
      return { ...state, jump: { id: action.id, nonce: ++jumpCounter } };

    // Back to the latest messages
    case 'presentLoaded':
      return {
        ...state,
        messages: sortById(action.messages),
        hasMore: action.messages.length >= PAGE_SIZE,
        hasNewer: false,
        loadingOlder: false,
        loadingNewer: false,
        jump: { id: null, nonce: ++jumpCounter },
      };

    case 'newerRequested':
      return { ...state, loadingNewer: true };

    case 'newerLoaded':
      return {
        ...state,
        loadingNewer: false,
        messages: upsert(state.messages, action.messages),
        hasNewer: action.messages.length >= PAGE_SIZE,
      };

    case 'newerFailed':
      return { ...state, loadingNewer: false };

    case 'failed':
      return { ...state, status: 'error' };

    case 'olderRequested':
      return { ...state, loadingOlder: true };

    case 'olderLoaded':
      return {
        ...state,
        loadingOlder: false,
        messages: upsert(state.messages, action.messages),
        hasMore: action.messages.length >= PAGE_SIZE,
      };

    case 'olderFailed':
      return { ...state, loadingOlder: false };

    case 'upserted': {
      // A message from someone who was typing ends their indicator
      const typing = { ...state.typing };
      if (action.message.author) delete typing[action.message.author.id];
      // Viewing older messages: only update the loaded ones (new ones come with "Jump to present")
      const known = state.messages.some((message) => message.id === action.message.id);
      if (state.hasNewer && !known) return { ...state, typing };
      // An update of an older message that isn't loaded (e.g. someone pinned it): not ours to show
      const oldest = state.messages[0];
      if (!known && oldest && action.message.id < oldest.id) return { ...state, typing };
      // Sending a message means I've read everything: the "New messages" line goes away
      const mine = !known && state.meId !== null && action.message.author?.id === state.meId;
      return {
        ...state,
        messages: upsert(state.messages, [action.message]),
        typing,
        unreadSince: mine ? null : state.unreadSince,
      };
    }

    case 'removed':
      return { ...state, messages: state.messages.filter((message) => message.id !== action.id) };

    case 'groupUpdated':
      return { ...state, group: action.group };

    case 'removedFromGroup':
      return { ...state, removed: true };

    case 'memberStatus':
      if (!state.group) return state;
      return {
        ...state,
        group: {
          ...state.group,
          members: state.group.members.map((member) =>
            member.id === action.userId ? { ...member, status_id: action.statusId } : member,
          ),
        },
      };

    case 'typing':
      return { ...state, typing: { ...state.typing, [action.userId]: { name: action.name, until: action.until } } };

    case 'typingExpired': {
      const typing = Object.fromEntries(
        Object.entries(state.typing).filter(([, entry]) => entry.until > action.now),
      );
      return Object.keys(typing).length === Object.keys(state.typing).length ? state : { ...state, typing };
    }

    default:
      return state;
  }
}

// "Leon is typing…", "Leon and Santy are typing…", "Several people are typing…"
// `exceptUserId`: leave out myself (my own typing shows in the member list only)
// The first message I haven't read (someone else's, newer than my last read): the
// "New messages" line goes above it. Null when everything is read or the line would be
// above the loaded messages.
export function firstUnreadId({ messages, unreadSince, meId, hasMore }) {
  if (!unreadSince) return null;
  const since = new Date(unreadSince).getTime();
  const index = messages.findIndex(
    (message) => message.author?.id !== meId && new Date(message.created_at).getTime() > since,
  );
  if (index === -1) return null;
  // The first loaded message is unread and there are older ones: the line isn't loaded yet
  if (index === 0 && hasMore) return null;
  return messages[index].id;
}

export function typingText(typing, exceptUserId) {
  const names = Object.entries(typing)
    .filter(([userId]) => Number(userId) !== exceptUserId)
    .map(([, entry]) => entry.name);
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return 'Several people are typing…';
}
