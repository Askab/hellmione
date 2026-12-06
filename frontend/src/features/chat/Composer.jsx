import { useEffect, useRef, useState } from 'react';
import RichTextEditor from '../../components/editor/RichTextEditor';
import { messageToEditorHtml } from '../../components/editor/editorHtml';
import { useCustomEmojis } from '../../components/emoji/useCustomEmojis';
import { CloseIcon, PaperclipIcon, SendIcon } from '../../components/icons';
import AttachmentTray from './attachments/AttachmentTray';
import { ACCEPT_ATTRIBUTE } from './attachments/attachmentTypes';

const NO_ATTACHMENTS = { items: [], fileIds: [], uploading: false, failed: false, add() {}, remove() {}, retry() {}, clear() {} };

// Message input with the mini editor. Enter sends, Shift+Enter adds a line, Escape cancels
// reply/edit, Arrow Up in an empty box edits your last message.
// Files: paperclip button, paste (Ctrl+V) or drop on the conversation; `attachments` is
// useAttachmentUploads() of the conversation (uploads start at once).
// Remount it (key) when `editing` changes, so the editor loads that message.
export default function Composer({
  replyTo,
  editing,
  onCancel,
  onSend,
  onSaveEdit,
  onEditLast,
  onTyping,
  disabled,
  attachments = NO_ATTACHMENTS,
  // "@" suggestions: { members, groupChat }
  mentions = null,
}) {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const { emojis: customEmojis } = useCustomEmojis();
  const [hasContent, setHasContent] = useState(Boolean(editing));
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (replyTo || editing) editorRef.current?.focus();
  }, [replyTo, editing]);

  const withFiles = !editing && attachments.items.length > 0;
  const canSend = (hasContent || withFiles) && !attachments.uploading && !attachments.failed;

  async function submit() {
    const editor = editorRef.current;
    if (!editor || sending) return;
    const empty = editor.isEmpty();
    if (empty && !withFiles) return;
    if (withFiles && (attachments.uploading || attachments.failed)) {
      setError(attachments.failed ? 'Remove or retry the files that failed to upload.' : 'Wait until the files are uploaded.');
      return;
    }

    setSending(true);
    setError('');
    try {
      const html = empty ? '' : editor.getHtml();
      if (editing) await onSaveEdit(editing.id, html);
      else await onSend(html, replyTo?.id, attachments.fileIds);
      editor.clear();
      attachments.clear();
      onCancel();
    } catch (requestError) {
      const errors = requestError?.data?.errors ?? {};
      const fileError = Object.entries(errors).find(([field]) => field.startsWith('file_ids'))?.[1]?.[0];
      setError(errors.html?.[0] ?? (fileError ? 'Some files could not be sent. Remove and attach them again.' : null) ?? 'Could not send the message. Please try again.');
    } finally {
      setSending(false);
      editor.focus();
    }
  }

  // A GIF goes out at once as its own message (like Discord); typed text stays in the box
  async function sendGif(gif) {
    if (sending) return;
    setSending(true);
    setError('');
    try {
      await onSend('', replyTo?.id, [], gif);
      if (replyTo) onCancel();
    } catch {
      setError('Could not send the GIF. Please try again.');
    } finally {
      setSending(false);
      editorRef.current?.focus();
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
      // Pasted files/screenshots become attachments (before the editor sees the paste)
      onPasteCapture={(event) => {
        const files = event.clipboardData?.files;
        if (editing || !files?.length) return;
        event.preventDefault();
        event.stopPropagation();
        attachments.add(files);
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
      {attachments.problem && <p className="field-error" role="alert">{attachments.problem}</p>}
      {!editing && <AttachmentTray items={attachments.items} onRemove={attachments.remove} onRetry={attachments.retry} />}
      <div className="composer__row">
        {!editing && (
          <>
            <button
              type="button"
              className="composer__attach"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              aria-label="Attach files"
              title="Attach files"
            >
              <PaperclipIcon />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept={ACCEPT_ATTRIBUTE}
              data-testid="attachment-input"
              onChange={(event) => {
                attachments.add(event.target.files);
                event.target.value = '';
              }}
            />
          </>
        )}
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
          onGifSelect={editing ? undefined : sendGif}
          mentions={mentions}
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
          disabled={disabled || sending || !canSend}
          title={attachments.uploading && withFiles ? 'Uploading…' : undefined}
          aria-label={editing ? 'Save message' : 'Send message'}
        >
          <SendIcon />
        </button>
      </div>
    </form>
  );
}
