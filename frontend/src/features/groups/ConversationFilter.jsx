// "Groups" / "Chats" filter of the conversation list; clicking the active one shows all again
export default function ConversationFilter({ value, onChange }) {
  const option = (id, label) => (
    <button
      type="button"
      className={`conversation-filter__option${value === id ? ' is-active' : ''}`}
      aria-pressed={value === id}
      onClick={() => onChange(value === id ? 'all' : id)}
    >
      {label}
    </button>
  );

  return (
    <div className="conversation-filter" role="group" aria-label="Show">
      {option('groups', 'Groups')}
      {option('chats', 'Chats')}
    </div>
  );
}
