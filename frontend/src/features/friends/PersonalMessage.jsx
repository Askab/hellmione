import { useState } from 'react';
import { PERSONAL_MESSAGE_MAX } from './friendStatuses';

// My personal message ("Share a quick message"), edited in place: Enter or leaving saves,
// Escape cancels
export default function PersonalMessage({ value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');

  const save = async () => {
    setEditing(false);
    if (draft.trim() === value) return;
    setError('');
    try {
      await onSave(draft.trim());
    } catch {
      setDraft(value);
      setError('Could not save your message.');
    }
  };

  if (editing) {
    return (
      <input
        className="personal-message__input"
        aria-label="Personal message"
        value={draft}
        maxLength={PERSONAL_MESSAGE_MAX}
        autoFocus
        placeholder="Share a quick message"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          else if (event.key === 'Escape') {
            event.stopPropagation();
            setDraft(value);
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <>
      <button
        type="button"
        className={`personal-message${value ? '' : ' is-empty'}`}
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        title="Edit your personal message"
      >
        {value || 'Share a quick message'}
      </button>
      {error && <span className="personal-message__error" role="alert">{error}</span>}
    </>
  );
}
