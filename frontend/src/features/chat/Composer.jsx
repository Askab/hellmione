import { useEffect, useRef, useState } from 'react';
import { CloseIcon, SendIcon } from '../../components/icons';

const MAX_LENGTH = 4000;

// Plain-text message input. Enter sends, Shift+Enter adds a line, Escape cancels reply/edit,
// Arrow Up in an empty box edits your last message. Remount it (key) when `editing` changes.
export default function Composer({ replyTo, editing, onCancel, onSend, onSaveEdit, onEditLast, onTyping, disabled }) {
  const [text, setText] = useState(editing?.text ?? '');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (replyTo || editing) inputRef.current?.focus();
  }, [replyTo, editing]);

  // Grow with the content up to a limit
  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }, [text]);

  async function submit() {
    const value = text.trim();
    if (!value || sending) return;

    setSending(true);
    setError('');
    try {
      if (editing) await onSaveEdit(editing.id, value);
      else await onSend(value, replyTo?.id);
      setText('');
      onCancel();
    } catch (requestError) {
      setError(requestError?.data?.errors?.text?.[0] ?? 'Could not send the message. Please try again.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    } else if (event.key === 'Escape' && (replyTo || editing)) {
      setText('');
      onCancel();
    } else if (event.key === 'ArrowUp' && text === '' && !editing) {
      onEditLast?.();
    }
  }

  const banner = editing ? 'Editing message' : replyTo ? `Replying to ${replyTo.author?.name ?? 'message'}` : null;

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {banner && (
        <div className="composer__banner">
          <span>{banner}</span>
          <button
            type="button"
            className="icon-button"
            onClick={() => {
              setText('');
              onCancel();
            }}
            aria-label={editing ? 'Cancel editing' : 'Cancel reply'}
          >
            <CloseIcon size={16} />
          </button>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="composer__row">
        <textarea
          ref={inputRef}
          className="composer__input"
          rows={1}
          maxLength={MAX_LENGTH}
          placeholder="Type or paste your content here!"
          aria-label="Message"
          value={text}
          disabled={disabled}
          onChange={(event) => {
            setText(event.target.value);
            if (event.target.value) onTyping?.();
          }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="composer__send"
          disabled={disabled || sending || !text.trim()}
          aria-label={editing ? 'Save message' : 'Send message'}
        >
          <SendIcon />
        </button>
      </div>
    </form>
  );
}
