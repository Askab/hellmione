import { useEffect, useRef, useState } from 'react';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { messageToEditorHtml } from '../../components/editor/editorHtml';
import { useCustomEmojis } from '../../components/emoji/useCustomEmojis';
import { CloseIcon, SendIcon } from '../../components/icons';

// Message input with the mini editor. Enter sends, Shift+Enter adds a line, Escape cancels
// reply/edit, Arrow Up in an empty box edits your last message.
// Remount it (key) when `editing` changes, so the editor loads that message.
export default function Composer({ replyTo, editing, onCancel, onSend, onSaveEdit, onEditLast, onTyping, disabled }) {
  const editorRef = useRef(null);
  const { emojis: customEmojis } = useCustomEmojis();
  const [hasContent, setHasContent] = useState(Boolean(editing));
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (replyTo || editing) editorRef.current?.focus();
  }, [replyTo, editing]);

  async function submit() {
    const editor = editorRef.current;
    if (!editor || editor.isEmpty() || sending) return;

    setSending(true);
    setError('');
    try {
      const html = editor.getHtml();
      if (editing) await onSaveEdit(editing.id, html);
      else await onSend(html, replyTo?.id);
      editor.clear();
      onCancel();
    } catch (requestError) {
      setError(requestError?.data?.errors?.html?.[0] ?? 'Could not send the message. Please try again.');
    } finally {
      setSending(false);
      editor.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && (replyTo || editing)) {
      event.preventDefault();
      editorRef.current.clear();
      onCancel();
    } else if (event.key === 'ArrowUp' && !editing && editorRef.current.isEmpty()) {
      event.preventDefault();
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
          <button type="button" className="icon-button" onClick={onCancel} aria-label={editing ? 'Cancel editing' : 'Cancel reply'}>
            <CloseIcon size={16} />
          </button>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="composer__row">
        <RichTextEditor
          ref={editorRef}
          id="message-input"
          label="Message"
          multiline
          placeholder="Type or paste your content here!"
          initialHtml={editing ? messageToEditorHtml(editing.html) : ''}
          disabled={disabled}
          className="composer__editor"
          emoji
          customEmojis={customEmojis}
          onChange={(html) => {
            // Text or custom emoticons (images)
            const filled = html.replace(/<(?!img\b)[^>]*>/g, '').trim() !== '';
            setHasContent(filled);
            if (filled) onTyping?.();
          }}
          onSubmit={submit}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="composer__send"
          disabled={disabled || sending || !hasContent}
          aria-label={editing ? 'Save message' : 'Send message'}
        >
          <SendIcon />
        </button>
      </div>
    </form>
  );
}
