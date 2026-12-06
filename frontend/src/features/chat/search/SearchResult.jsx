import MessagePreview from '../MessagePreview';

// One search hit (searched words marked) with "Jump"
export default function SearchResult({ message, words, onJump }) {
  return (
    <li className="search-result">
      <MessagePreview message={message} words={words} />
      <button type="button" className="search-result__jump" onClick={() => onJump(message)} aria-label={`Jump to the message of ${message.author?.name ?? 'Unknown'}`}>
        Jump
      </button>
    </li>
  );
}
