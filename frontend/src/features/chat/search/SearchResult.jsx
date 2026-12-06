import Avatar from '../../../components/Avatar';
import UserName from '../../../components/UserName';
import { formatMessageTime } from '../../../utils/time';
import { sanitizeRichHtml } from '../../../utils/sanitizeHtml';
import { highlightHtml } from './searchHighlight';

// One search hit: author, time, the text with the searched words marked, what is attached, Jump
export default function SearchResult({ message, words, onJump }) {
  const html = message.html ? highlightHtml(sanitizeRichHtml(message.html), words) : '';
  const files = message.files ?? [];

  return (
    <li className="search-result">
      <Avatar user={message.author ?? { name: '?' }} size={36} />
      <div className="search-result__body">
        <div className="search-result__meta">
          <span className="search-result__author">{message.author ? <UserName user={message.author} /> : 'Unknown'}</span>
          <time dateTime={message.created_at}>{formatMessageTime(message.created_at)}</time>
        </div>
        {html && (
          // Sanitized, then only <mark> added around text
          <div className="search-result__text" dangerouslySetInnerHTML={{ __html: html }} />
        )}
        {(files.length > 0 || message.gif) && (
          <p className="search-result__extras">
            {files.length > 0 && (
              <span>📎 {files.length === 1 ? files[0].name : `${files.length} files`}</span>
            )}
            {message.gif && <span className="search-result__gif">GIF{message.gif.title ? ` · ${message.gif.title}` : ''}</span>}
          </p>
        )}
      </div>
      <button type="button" className="search-result__jump" onClick={() => onJump(message)} aria-label={`Jump to the message of ${message.author?.name ?? 'Unknown'}`}>
        Jump
      </button>
    </li>
  );
}
