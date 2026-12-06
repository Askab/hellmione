import { useEffect, useLayoutEffect, useRef } from 'react';
import MessageItem from './MessageItem';

const COMPACT_WINDOW_MS = 5 * 60 * 1000;
const NEAR_BOTTOM_PX = 120;

function isCompact(previous, message) {
  return (
    previous &&
    previous.type === 'message' &&
    message.type === 'message' &&
    previous.author?.id === message.author?.id &&
    !message.reply_to &&
    new Date(message.created_at) - new Date(previous.created_at) < COMPACT_WINDOW_MS
  );
}

// Scrollable message history: loads older messages at the top (keeping the scroll
// position) and follows new messages while the user is at the bottom.
export default function MessageList({
  messages,
  hasMore,
  loadingOlder,
  onLoadOlder,
  onReply,
  onOpenMenu,
  onAddReaction,
  onToggleReaction,
  onRemoveAttachment,
}) {
  const scrollRef = useRef(null);
  const stickToBottom = useRef(true);
  const previousHeight = useRef(0);
  const previousFirstId = useRef(null);

  // Before paint: keep position when older messages were prepended, otherwise follow the bottom
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const firstId = messages[0]?.id ?? null;
    const prepended = previousFirstId.current !== null && firstId !== previousFirstId.current;

    if (prepended) {
      element.scrollTop += element.scrollHeight - previousHeight.current;
    } else if (stickToBottom.current) {
      element.scrollTop = element.scrollHeight;
    }

    previousHeight.current = element.scrollHeight;
    previousFirstId.current = firstId;
  }, [messages]);

  // Load older messages if the first page doesn't fill the view
  useEffect(() => {
    const element = scrollRef.current;
    if (element && hasMore && !loadingOlder && element.scrollHeight <= element.clientHeight) {
      onLoadOlder();
    }
  }, [hasMore, loadingOlder, onLoadOlder, messages]);

  function handleScroll() {
    const element = scrollRef.current;
    stickToBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
    if (element.scrollTop < 80 && hasMore && !loadingOlder) onLoadOlder();
  }

  return (
    <div className="message-list" ref={scrollRef} onScroll={handleScroll} role="log" aria-label="Messages" aria-live="polite">
      {loadingOlder && <p className="message-list__hint" role="status">Loading older messages…</p>}
      {!hasMore && messages.length > 0 && <p className="message-list__hint">This is the beginning of the conversation.</p>}
      {messages.length === 0 && <p className="message-list__hint">No messages yet. Say hi!</p>}

      <ol className="message-list__items">
        {messages.map((message, index) => (
          <MessageItem
            key={message.id}
            message={message}
            compact={isCompact(messages[index - 1], message)}
            onReply={onReply}
            onOpenMenu={onOpenMenu}
            onAddReaction={onAddReaction}
            onToggleReaction={onToggleReaction}
            onRemoveAttachment={onRemoveAttachment}
          />
        ))}
      </ol>
    </div>
  );
}
