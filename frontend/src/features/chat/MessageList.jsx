import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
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
// position) and follows new messages while the user is at the bottom. After a jump (`jump`:
// { id, nonce }) it centres and flashes that message, and loads newer ones at the bottom.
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
  hasNewer = false,
  loadingNewer = false,
  onLoadNewer,
  jump = null,
  newMessagesFromId = null,
}) {
  const scrollRef = useRef(null);
  const stickToBottom = useRef(true);
  const previousHeight = useRef(0);
  const previousFirstId = useRef(null);
  const handledJump = useRef(null);

  // Before paint: keep position when older messages were prepended, otherwise follow the bottom
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const firstId = messages[0]?.id ?? null;
    const prepended = previousFirstId.current !== null && firstId !== previousFirstId.current;

    if (jump && jump.nonce !== handledJump.current) {
      handledJump.current = jump.nonce;
      const target = jump.id !== null ? element.querySelector(`#message-${jump.id}`) : null;
      if (target) {
        target.scrollIntoView?.({ block: 'center' });
        stickToBottom.current = false;
      } else {
        element.scrollTop = element.scrollHeight;
        stickToBottom.current = true;
      }
    } else if (prepended) {
      element.scrollTop += element.scrollHeight - previousHeight.current;
    } else if (stickToBottom.current) {
      element.scrollTop = element.scrollHeight;
    }

    previousHeight.current = element.scrollHeight;
    previousFirstId.current = firstId;
  }, [messages, jump]);

  // Load older messages if the first page doesn't fill the view
  useEffect(() => {
    const element = scrollRef.current;
    if (element && hasMore && !loadingOlder && element.scrollHeight <= element.clientHeight) {
      onLoadOlder();
    }
  }, [hasMore, loadingOlder, onLoadOlder, messages]);

  function handleScroll() {
    const element = scrollRef.current;
    const nearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
    // Only the latest messages follow the bottom
    stickToBottom.current = nearBottom && !hasNewer;
    if (element.scrollTop < 80 && hasMore && !loadingOlder) onLoadOlder();
    if (nearBottom && hasNewer && !loadingNewer) onLoadNewer?.();
  }

  return (
    <div className="message-list" ref={scrollRef} onScroll={handleScroll} role="log" aria-label="Messages" aria-live="polite">
      {loadingOlder && <p className="message-list__hint" role="status">Loading older messages…</p>}
      {!hasMore && messages.length > 0 && <p className="message-list__hint">This is the beginning of the conversation.</p>}
      {messages.length === 0 && <p className="message-list__hint">No messages yet. Say hi!</p>}

      <ol className="message-list__items">
        {messages.map((message, index) => (
          <Fragment key={message.id}>
          {message.id === newMessagesFromId && (
            <li className="message-list__new" role="separator" aria-label="New messages">
              <span>New</span>
            </li>
          )}
          <MessageItem
            message={message}
            compact={isCompact(messages[index - 1], message)}
            onReply={onReply}
            onOpenMenu={onOpenMenu}
            onAddReaction={onAddReaction}
            onToggleReaction={onToggleReaction}
            onRemoveAttachment={onRemoveAttachment}
            highlighted={jump?.id === message.id}
          />
          </Fragment>
        ))}
      </ol>
      {loadingNewer && <p className="message-list__hint" role="status">Loading newer messages…</p>}
    </div>
  );
}
