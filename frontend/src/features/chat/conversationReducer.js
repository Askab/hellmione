// State of the open conversation. Pure, so it can be tested without React.

export const PAGE_SIZE = 30;

export const initialConversation = {
  status: 'loading', // loading | ready | error
  group: null,
  messages: [], // oldest first, unique by id
  hasMore: false,
  loadingOlder: false,
  typing: {}, // userId -> { name, until }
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
      };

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
      return { ...state, messages: upsert(state.messages, [action.message]), typing };
    }

    case 'removed':
      return { ...state, messages: state.messages.filter((message) => message.id !== action.id) };

    case 'groupUpdated':
      return { ...state, group: action.group };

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
export function typingText(typing, exceptUserId) {
  const names = Object.entries(typing)
    .filter(([userId]) => Number(userId) !== exceptUserId)
    .map(([, entry]) => entry.name);
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return 'Several people are typing…';
}
