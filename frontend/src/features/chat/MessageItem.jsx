import { memo, useContext, useMemo, useState } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { LogoutIcon, SmileIcon } from '../../components/icons';
import { sanitizeRichHtml } from '../../utils/sanitizeHtml';
import { formatMessageTime } from '../../utils/time';
import MessageAttachments from './attachments/MessageAttachments';
import MessageGif from './MessageGif';
import { MentionContext } from './mentions/MentionContext';
import { renderChips } from './mentions/renderChips';
import { useMinuteTick } from './mentions/useMinuteTick';
import MessageReactions from './MessageReactions';

const SYSTEM_TEXT = {
  joined: 'joined the group',
  left: 'left the group',
  kicked: 'was removed from the group',
};

// One chat message. `compact` hides avatar and name for consecutive messages of the same author.
// Right click (or the Menu key / Shift+F10) opens the message menu via `onOpenMenu`.
function MessageItem({ message, compact, onReply, onOpenMenu, onAddReaction, onToggleReaction, onRemoveAttachment, highlighted = false }) {
  const mentions = useContext(MentionContext);
  const [hasRelative, setHasRelative] = useState(false);
  const tick = useMinuteTick(hasRelative);
  const content = useMemo(
    () => (message.html ? renderChips(sanitizeRichHtml(message.html), mentions) : { html: '', relative: false }),
    // `tick`: re-render relative times every minute
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [message.html, mentions, tick],
  );
  if (content.relative !== hasRelative) setHasRelative(content.relative);

  if (message.type !== 'message') {
    return (
      <li className="message message--system">
        <LogoutIcon size={18} />
        <span>
          <strong>{message.author?.name ?? 'Someone'}</strong> {SYSTEM_TEXT[message.type]}
        </span>
        <time dateTime={message.created_at}>{formatMessageTime(message.created_at)}</time>
      </li>
    );
  }

  const openMenuAt = (element) => {
    const rect = element.getBoundingClientRect();
    onOpenMenu(message, { x: rect.left, y: rect.bottom });
  };

  return (
    <li
      className={`message${compact ? ' message--compact' : ''}${message.pinned ? ' message--pinned' : ''}${highlighted ? ' message--jump-target' : ''}${message.mentions_me ? ' message--mentions-me' : ''}`}
      id={`message-${message.id}`}
      onContextMenu={(event) => {
        event.preventDefault();
        onOpenMenu(message, { x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
          event.preventDefault();
          openMenuAt(event.currentTarget.querySelector('.message__body'));
        }
      }}
    >
      <div className="message__gutter">
        {!compact && <Avatar user={message.author} size={40} />}
      </div>

      <div className="message__body">
        {!compact && (
          <div className="message__header">
            <UserName user={message.author} className="message__author" />
            {message.author?.title && (
              <span className="message__title">
                <span className="message__bracket">[</span> {message.author.title}{' '}
                <span className="message__bracket">]</span>
              </span>
            )}
            <time className="message__time" dateTime={message.created_at}>
              {formatMessageTime(message.created_at)}
            </time>
            {message.pinned && <span className="message__pinned" title="Pinned">📌 Pinned</span>}
          </div>
        )}
        {compact && message.pinned && <span className="message__pinned" title="Pinned">📌 Pinned</span>}

        {message.reply_to && (
          <a className="message__reply" href={`#message-${message.reply_to.id}`}>
            <strong>{message.reply_to.author_name}</strong> {message.reply_to.text}
          </a>
        )}

        {message.html && (
          <div
            className={`message__content${message.is_own ? ' is-own' : ''}`}
            // Sanitized on the server and again here (legacy rich content)
            dangerouslySetInnerHTML={{ __html: content.html }}
          />
        )}

        {message.gif && <MessageGif gif={message.gif} />}

        <MessageAttachments
          files={message.files}
          onRemove={message.is_own && onRemoveAttachment ? (file) => onRemoveAttachment(message, file) : undefined}
        />

        {message.edited && <span className="message__edited">(edited)</span>}

        <MessageReactions message={message} onToggle={onToggleReaction} onAdd={onAddReaction} />
      </div>

      <div className="message__actions" role="group" aria-label="Message actions">
        <button
          type="button"
          className="icon-button"
          onClick={(event) => onAddReaction(message, event.currentTarget.getBoundingClientRect())}
          aria-label="Add reaction"
          title="Add reaction"
        >
          <SmileIcon size={18} />
        </button>
        <button type="button" className="icon-button" onClick={() => onReply(message)} aria-label="Reply" title="Reply">
          ↩
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={(event) => openMenuAt(event.currentTarget)}
          aria-label="More actions"
          aria-haspopup="menu"
          title="More"
        >
          ⋯
        </button>
      </div>
    </li>
  );
}

export default memo(MessageItem);
