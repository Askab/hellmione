import ReactionEmoji from './ReactionEmoji';

// Reaction chips under a message (emoji + count; highlighted when I reacted)
export default function MessageReactions({ message, onToggle, onAdd }) {
  if (!message.reactions?.length) return null;

  return (
    <div className="message-reactions" role="group" aria-label="Reactions">
      {message.reactions.map((reaction) => {
        const who = reaction.users.join(', ') + (reaction.count > reaction.users.length ? ` and ${reaction.count - reaction.users.length} more` : '');
        return (
          <button
            key={reaction.emoji}
            type="button"
            className={`message-reactions__chip${reaction.me ? ' is-mine' : ''}`}
            aria-pressed={reaction.me}
            aria-label={`${reaction.emoji} ${reaction.count} ${reaction.count === 1 ? 'reaction' : 'reactions'} (${who})`}
            title={`Reacted by ${who}`}
            onClick={() => onToggle(message, reaction.emoji)}
          >
            <ReactionEmoji emoji={reaction.emoji} size={18} />
            <span className="message-reactions__count">{reaction.count}</span>
          </button>
        );
      })}
      <button
        type="button"
        className="message-reactions__chip message-reactions__add"
        aria-label="Add reaction"
        title="Add reaction"
        onClick={(event) => onAdd(message, event.currentTarget.getBoundingClientRect())}
      >
        🙂<span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
