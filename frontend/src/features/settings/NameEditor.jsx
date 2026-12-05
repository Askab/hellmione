import { useEffect, useRef } from 'react';
import { RedoIcon, UndoIcon, UserIcon } from '../../components/icons';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';

const FONT_SIZES = ['14px', '16px', '18px', '20px', '24px'];

const FORMAT_BUTTONS = [
  { command: 'bold', label: 'Bold', text: 'B', style: { fontWeight: 700 } },
  { command: 'italic', label: 'Italic', text: 'I', style: { fontStyle: 'italic' } },
  { command: 'underline', label: 'Underline', text: 'U', style: { textDecoration: 'underline' } },
  { command: 'strikeThrough', label: 'Strikethrough', text: 'S', style: { textDecoration: 'line-through' } },
  { command: 'subscript', label: 'Subscript', text: 'x₂' },
  { command: 'superscript', label: 'Superscript', text: 'x²' },
];

// Single-line rich text input for the display name (inline formatting only).
// The backend sanitizes the HTML again on save.
export default function NameEditor({ id, labelledBy, describedBy, initialHtml, onChange, invalid }) {
  const editorRef = useRef(null);

  // Set the content only when the initial value changes, so typing keeps the caret
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = sanitizeInlineHtml(initialHtml);
    }
  }, [initialHtml]);

  function emitChange() {
    onChange(editorRef.current.innerHTML);
  }

  function run(command, value) {
    editorRef.current.focus();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(command, false, value);
    emitChange();
  }

  // execCommand('fontSize') only knows sizes 1–7: mark the selection with 7, then swap in pixels
  function setFontSize(size) {
    run('fontSize', '7');
    const editor = editorRef.current;

    editor.querySelectorAll('font[size="7"]').forEach((font) => {
      const span = document.createElement('span');
      span.style.fontSize = size;
      span.append(...font.childNodes);
      font.replaceWith(span);
    });
    editor.querySelectorAll('[style*="xxx-large"]').forEach((element) => {
      element.style.fontSize = size;
    });

    emitChange();
  }

  // Keep the text selection when clicking toolbar buttons
  const keepSelection = (event) => event.preventDefault();

  return (
    <div className="name-editor">
      <div className="name-editor__toolbar" role="toolbar" aria-label="Name formatting">
        <button type="button" className="icon-button" onMouseDown={keepSelection} onClick={() => run('undo')} aria-label="Undo">
          <UndoIcon size={20} />
        </button>
        <button type="button" className="icon-button" onMouseDown={keepSelection} onClick={() => run('redo')} aria-label="Redo">
          <RedoIcon size={20} />
        </button>

        <select
          className="name-editor__select"
          aria-label="Font size"
          defaultValue=""
          onChange={(event) => {
            if (event.target.value) setFontSize(event.target.value);
            event.target.value = '';
          }}
        >
          <option value="" disabled>Aᵀ</option>
          {FONT_SIZES.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>

        <label className="name-editor__color" title="Text color">
          <span aria-hidden="true">A</span>
          <input type="color" aria-label="Text color" defaultValue="#ff4d4d" onChange={(event) => run('foreColor', event.target.value)} />
        </label>
        <label className="name-editor__color name-editor__color--background" title="Background color">
          <span aria-hidden="true">A</span>
          <input type="color" aria-label="Background color" defaultValue="#2ee62e" onChange={(event) => run('hiliteColor', event.target.value)} />
        </label>

        {FORMAT_BUTTONS.map(({ command, label, text, style }) => (
          <button
            key={command}
            type="button"
            className="icon-button name-editor__format"
            onMouseDown={keepSelection}
            onClick={() => run(command)}
            aria-label={label}
            style={style}
          >
            {text}
          </button>
        ))}
      </div>

      <div className={`name-editor__field${invalid ? ' is-invalid' : ''}`}>
        <UserIcon size={18} aria-hidden="true" />
        <div
          id={id}
          ref={editorRef}
          className="name-editor__input"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="false"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onInput={emitChange}
          onKeyDown={(event) => {
            // Names are single-line
            if (event.key === 'Enter') event.preventDefault();
          }}
          onPaste={(event) => {
            // Paste as plain text so foreign markup doesn't sneak in
            event.preventDefault();
            document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
          }}
        />
      </div>
    </div>
  );
}
