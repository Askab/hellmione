import { memo } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { FileIcon, LogoutIcon, PencilIcon, TrashIcon } from '../../components/icons';
import { sanitizeRichHtml } from '../../utils/sanitizeHtml';
import { formatMessageTime } from '../../utils/time';

const SYSTEM_TEXT = {
  joined: 'joined the group',
  left: 'left the group',
  kicked: 'was removed from the group',
};

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'];

// One chat message. `compact` hides avatar and name for consecutive messages of the same author.
function MessageItem({ message, compact, onReply, onEdit, onDelete }) {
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

  return (
    <li className={`message${compact ? ' message--compact' : ''}`} id={`message-${message.id}`}>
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
          </div>
        )}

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
      </div>

      <div className="message__actions" role="group" aria-label="Message actions">
        <button type="button" className="icon-button" onClick={() => onReply(message)} aria-label="Reply">
          ↩
        </button>
        {message.is_own && (
          <>
            <button type="button" className="icon-button" onClick={() => onEdit(message)} aria-label="Edit message">
              <PencilIcon size={18} />
            </button>
            <button type="button" className="icon-button" onClick={() => onDelete(message)} aria-label="Delete message">
              <TrashIcon size={18} />
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export default memo(MessageItem);
