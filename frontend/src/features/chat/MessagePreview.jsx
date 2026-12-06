import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { sanitizeRichHtml } from '../../utils/sanitizeHtml';
import { formatMessageTime } from '../../utils/time';
import { highlightHtml } from './search/searchHighlight';
import './MessagePreview.css';

// A compact message (search hits, pinned messages): author, time, text (searched `words` marked),
// what is attached. Renders the avatar and the body side by side.
export default function MessagePreview({ message, words = [] }) {
  const html = message.html ? highlightHtml(sanitizeRichHtml(message.html), words) : '';
  const files = message.files ?? [];

  return (
    <>
      <Avatar user={message.author ?? { name: '?' }} size={36} />
      <div className="message-preview__body">
        <div className="message-preview__meta">
          <span className="message-preview__author">{message.author ? <UserName user={message.author} /> : 'Unknown'}</span>
          <time dateTime={message.created_at}>{formatMessageTime(message.created_at)}</time>
        </div>
        {html && (
          // Sanitized, then only <mark> added around text
          <div className="message-preview__text" dangerouslySetInnerHTML={{ __html: html }} />
        )}
        {(files.length > 0 || message.gif) && (
          <p className="message-preview__extras">
            {files.length > 0 && <span>📎 {files.length === 1 ? files[0].name : `${files.length} files`}</span>}
            {message.gif && <span className="message-preview__gif">GIF{message.gif.title ? ` · ${message.gif.title}` : ''}</span>}
          </p>
        )}
      </div>
    </>
  );
}
