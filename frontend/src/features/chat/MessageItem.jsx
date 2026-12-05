import { memo } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { FileIcon, LogoutIcon, SmileIcon } from '../../components/icons';
import { sanitizeRichHtml } from '../../utils/sanitizeHtml';
import { formatMessageTime } from '../../utils/time';
import MessageReactions from './MessageReactions';

const SYSTEM_TEXT = {
  joined: 'joined the group',
  left: 'left the group',
  kicked: 'was removed from the group',
};

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'];

// One chat message. `compact` hides avatar and name for consecutive messages of the same author.
// Right click (or the Menu key / Shift+F10) opens the message menu via `onOpenMenu`.
function MessageItem({ message, compact, onReply, onOpenMenu, onAddReaction, onToggleReaction }) {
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
      className={`message${compact ? ' message--compact' : ''}${message.pinned ? ' message--pinned' : ''}`}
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

        <div
          className={`message__content${message.is_own ? ' is-own' : ''}`}
          // Sanitized on the server and again here (legacy rich content)
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(message.html) }}
        />

        {message.files.length > 0 && (
          <ul className="message__files">
            {message.files.map((file) => (
              <li key={file.id}>
                {IMAGE_EXTENSIONS.includes(file.ext?.toLowerCase()) ? (
                  <a href={file.url} target="_blank" rel="noreferrer">
                    <img src={file.url} alt={file.name} className="message__image" loading="lazy" />
                  </a>
                ) : (
                  <a href={file.url} target="_blank" rel="noreferrer" className="message__file">
                    <FileIcon size={20} /> {file.name}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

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
