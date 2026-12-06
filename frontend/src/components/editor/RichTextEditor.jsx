import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import EmojiPicker, { EmojiGlyph } from '../emoji/EmojiPicker';
import ExpressionPicker from '../expressions/ExpressionPicker';
import { findByShortcode, loadEmojiData, searchEmojis, withSkinTone } from '../emoji/emojiData';
import { addRecentEmoji, getSkinTone } from '../emoji/emojiPrefs';
import { RedoIcon, SmileIcon, UndoIcon } from '../icons';
import {
  clearFormatting,
  hasSelection,
  insertEmoji,
  insertLineBreak,
  insertPlainText,
  isFormatActive,
  plainInsertionPoint,
  setStyle,
  shortcodeBeforeCaret,
  styleValue,
  toggleFormat,
  insertAtom,
  mentionBeforeCaret,
} from './engine';
import Avatar from '../Avatar';
import UserName from '../UserName';
import AtomForm from './AtomForm';
import { gameAtom, mentionAtom, timestampAtom } from './atoms';
import { isEditorEmpty, serializeEditor, toEditorHtml } from './editorHtml';
import { mentionSuggestions } from './mentionSuggestions';
import { FONT_FAMILIES, FONT_SIZES, TAG_FORMATS } from './formats';
import { History } from './History';
import { getOffsets, rangeFromOffsets, selectOffsets, selectionRangeIn } from './selection';
import './RichTextEditor.css';

const NO_SELECTION = { has: false, active: {}, color: '', backgroundColor: '', fontSize: '', fontFamily: '' };

const SUGGESTION_LIMIT = 8;
const NO_SUGGESTIONS = { items: [], active: 0 };

const FORMAT_BUTTONS = [
  ['bold', 'B', { fontWeight: 700 }],
  ['italic', 'I', { fontStyle: 'italic' }],
  ['underline', 'U', { textDecoration: 'underline' }],
  ['strike', 'S', { textDecoration: 'line-through' }],
  ['subscript', 'x₂'],
  ['superscript', 'x²'],
];

const unquote = (family) => family.split(',')[0].trim().replace(/^["']|["']$/g, '');

// rgb(255, 0, 0) → #ff0000 (value of <input type="color">)
function toHex(color) {
  const match = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) return /^#[0-9a-f]{6}$/i.test(color) ? color : null;
  return `#${match.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
}

// Mini rich text editor (Slack-like). Formatting only applies to selected text.
// Uncontrolled: give `initialHtml` and remount (key) to load other content; read it with
// the `ref` handle (getHtml, isEmpty, clear, focus) or `onChange(html)`.
// `emoji` adds the emoji picker and Discord-like :code: suggestions; `customEmojis`
// (server emoticons, inserted as images) are offered too.
export default function RichTextEditor({
  ref,
  id: idProp,
  initialHtml = '',
  multiline = false,
  placeholder = '',
  label,
  labelledBy,
  describedBy,
  invalid = false,
  disabled = false,
  onChange,
  onSubmit,
  onKeyDown,
  emoji = false,
  customEmojis = [],
  // With it, a GIF button opens the GIFs/Emoji picker; a picked GIF is passed here (not inserted)
  onGifSelect,
  // "@" suggestions: { members, groupChat } (members of the conversation; @everyone/@here in groups)
  mentions = null,
  className = '',
}) {
  const autoId = useId();
  const id = idProp ?? `editor-${autoId}`;
  const rootRef = useRef(null);
  const savedRange = useRef(null);
  const history = useRef(null);
  const [selection, setSelection] = useState(NO_SELECTION);
  const [empty, setEmpty] = useState(true);
  const [picker, setPicker] = useState(null); // null | 'emoji' | 'gif'
  const pickerOpen = picker !== null;
  const togglePicker = (tab) => setPicker((open) => (open === tab ? null : tab));
  const closePicker = useCallback(() => setPicker(null), []);
  const [suggestions, setSuggestions] = useState(NO_SUGGESTIONS);
  // @game / @time chosen: its details are asked for; `start`/`end` = the typed "@…" to replace
  const [pendingAtom, setPendingAtom] = useState(null);
  const emojiIndex = useRef(null);

  const emit = useCallback(() => {
    const root = rootRef.current;
    setEmpty(isEditorEmpty(root));
    onChange?.(serializeEditor(root));
  }, [onChange]);

  const snapshot = () => {
    const root = rootRef.current;
    const range = selectionRangeIn(root);
    return { html: root.innerHTML, ...(range ? getOffsets(root, range) : { start: 0, end: 0 }) };
  };

  const commit = useCallback(
    (options) => {
      history.current.push(snapshot(), options);
      emit();
    },
    [emit],
  );

  // @mention or :code suggestions for the text right before the caret
  const refreshSuggestions = useCallback(() => {
    const range = selectionRangeIn(rootRef.current);
    const mention = mentions ? mentionBeforeCaret(rootRef.current, range) : null;
    if (mention) {
      setSuggestions({ items: mentionSuggestions(mention.query, mentions.members, mentions.groupChat), active: 0 });
      return;
    }
    if (!emoji) {
      setSuggestions((current) => (current.items.length ? NO_SUGGESTIONS : current));
      return;
    }
    const match = shortcodeBeforeCaret(rootRef.current, range);
    const items = match ? searchEmojis(emojiIndex.current, customEmojis, match.code, SUGGESTION_LIMIT) : [];
    setSuggestions((current) => (items.length || current.items.length ? { items, active: 0 } : current));
  }, [emoji, customEmojis, mentions]);

  const refreshSelection = useCallback(() => {
    const root = rootRef.current;
    const range = selectionRangeIn(root);
    if (!range) return;

    savedRange.current = range.cloneRange();
    refreshSuggestions();
    if (!hasSelection(root, range)) {
      setSelection(NO_SELECTION);
      return;
    }

    setSelection({
      has: true,
      active: Object.fromEntries(Object.keys(TAG_FORMATS).map((format) => [format, isFormatActive(root, range, format)])),
      color: styleValue(root, range, 'color'),
      backgroundColor: styleValue(root, range, 'backgroundColor'),
      fontSize: styleValue(root, range, 'fontSize'),
      fontFamily: unquote(styleValue(root, range, 'fontFamily')),
    });
  }, [refreshSuggestions]);

  // Initial content
  useLayoutEffect(() => {
    const root = rootRef.current;
    root.innerHTML = toEditorHtml(initialHtml);
    history.current = new History({ html: root.innerHTML, start: 0, end: 0 });
    setEmpty(isEditorEmpty(root));
    // Only on mount: remount the editor to load different content
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', refreshSelection);
    return () => document.removeEventListener('selectionchange', refreshSelection);
  }, [refreshSelection]);

  // Applies an engine operation to the selection (or the last selection inside the editor)
  const apply = useCallback(
    (operation) => {
      const root = rootRef.current;
      const range = selectionRangeIn(root) ?? savedRange.current;
      if (disabled || !hasSelection(root, range)) return;

      const next = operation(root, range);
      root.focus();
      const selected = window.getSelection();
      selected.removeAllRanges();
      selected.addRange(next);
      commit();
      refreshSelection();
    },
    [commit, refreshSelection, disabled],
  );

  const restore = (state) => {
    if (!state) return;
    const root = rootRef.current;
    root.innerHTML = state.html;
    root.focus();
    selectOffsets(root, state.start, state.end);
    emit();
    refreshSelection();
  };

  const insertText = (text) => {
    const root = rootRef.current;
    const range = selectionRangeIn(root);
    if (!range) return;
    const caret = insertPlainText(root, range, text, multiline);
    const selected = window.getSelection();
    selected.removeAllRanges();
    selected.addRange(caret);
    commit({ typing: true });
  };

  // Insert an emoji at the caret (or instead of `replaceRange`, e.g. a typed :code)
  const insertEmojiChoice = (choice, replaceRange) => {
    const root = rootRef.current;
    let range = replaceRange ?? selectionRangeIn(root) ?? savedRange.current;
    if (!range || !root.contains(range.startContainer)) {
      range = document.createRange();
      range.selectNodeContents(root);
      range.collapse(false);
    }

    const shown = choice.custom ? choice : withSkinTone(choice, getSkinTone());
    root.focus();
    const caret = insertEmoji(root, range, shown, multiline);
    const selected = window.getSelection();
    selected.removeAllRanges();
    selected.addRange(caret);
    savedRange.current = caret.cloneRange();
    setSuggestions(NO_SUGGESTIONS);
    commit();
  };

  // Puts a chip instead of `range` and the caret after it
  const placeAtom = (range, atom) => {
    const root = rootRef.current;
    root.focus();
    const caret = insertAtom(root, range, atom);
    const selected = window.getSelection();
    selected.removeAllRanges();
    selected.addRange(caret);
    savedRange.current = caret.cloneRange();
    setSuggestions(NO_SUGGESTIONS);
    commit();
  };

  const chooseMention = (choice) => {
    const root = rootRef.current;
    const match = mentionBeforeCaret(root, selectionRangeIn(root) ?? savedRange.current);
    if (!match) return;
    if (choice.type === 'game' || choice.type === 'time') {
      setSuggestions(NO_SUGGESTIONS);
      setPendingAtom({ type: choice.type, ...getOffsets(root, match.range) });
      return;
    }
    placeAtom(match.range, mentionAtom(choice.type, choice.user));
  };

  const insertPendingAtom = (value) => {
    const { type, start, end } = pendingAtom;
    setPendingAtom(null);
    const range = rangeFromOffsets(rootRef.current, start, end);
    placeAtom(range, type === 'game' ? gameAtom(value.name) : timestampAtom(value.seconds, value.format));
  };

  const chooseSuggestion = (choice) => {
    if (choice.kind === 'mention') {
      chooseMention(choice);
      return;
    }
    const match = shortcodeBeforeCaret(rootRef.current, selectionRangeIn(rootRef.current));
    if (!match) return;
    addRecentEmoji(choice.id);
    insertEmojiChoice(choice, match.range);
  };

  const loadEmoji = () => {
    if (emoji && !emojiIndex.current) {
      loadEmojiData()
        .then((index) => {
          emojiIndex.current = index;
        })
        .catch(() => {});
    }
  };

  // Native beforeinput (React's onBeforeInput is a different, older event)
  useEffect(() => {
    const root = rootRef.current;

    function convertShortcode() {
      const match = shortcodeBeforeCaret(root, selectionRangeIn(root));
      const found = match && findByShortcode(emojiIndex.current, customEmojis, match.code);
      if (!found) return false;
      insertEmojiChoice(found, match.range);
      return true;
    }

    function handleBeforeInput(event) {
      const type = event.inputType;

      // Browser formatting (menus, shortcuts) would bypass our rules
      if (type.startsWith('format')) {
        event.preventDefault();
      } else if (type === 'historyUndo' || type === 'historyRedo') {
        event.preventDefault();
        restore(type === 'historyUndo' ? history.current.undo() : history.current.redo());
      } else if (type === 'insertFromDrop' || type === 'insertParagraph') {
        event.preventDefault();
      } else if (type === 'insertLineBreak') {
        event.preventDefault();
        if (multiline) insertText('\n');
      } else if (type === 'insertText' && event.data === ':' && emoji && convertShortcode()) {
        // A complete :code: became an emoji
        event.preventDefault();
      } else if (type === 'insertText' && event.data && !event.isComposing) {
        // Typed at the edge of a formatted run: insert as plain text
        const range = selectionRangeIn(root);
        if (range && plainInsertionPoint(root, range)) {
          event.preventDefault();
          insertText(event.data);
        }
      }
    }

    root.addEventListener('beforeinput', handleBeforeInput);
    return () => root.removeEventListener('beforeinput', handleBeforeInput);
  });

  useImperativeHandle(ref, () => ({
    focus: () => rootRef.current.focus(),
    getHtml: () => serializeEditor(rootRef.current),
    isEmpty: () => isEditorEmpty(rootRef.current),
    clear: () => {
      rootRef.current.innerHTML = '';
      history.current.reset({ html: '', start: 0, end: 0 });
      emit();
    },
  }));

  function handleSuggestionKeys(event) {
    const { items, active } = suggestions;
    if (!items.length) return false;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSuggestions({ items, active: (active + step + items.length) % items.length });
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      chooseSuggestion(items[active]);
    } else if (event.key === 'Escape') {
      setSuggestions(NO_SUGGESTIONS);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  function handleKeyDown(event) {
    if (handleSuggestionKeys(event)) return;
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    const shortcut = Object.entries(TAG_FORMATS).find(([, format]) => format.shortcut === key);

    if (mod && shortcut) {
      event.preventDefault();
      apply((root, range) => toggleFormat(root, range, shortcut[0]));
    } else if (mod && key === 'z' && !event.shiftKey) {
      event.preventDefault();
      restore(history.current.undo());
    } else if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) {
      event.preventDefault();
      restore(history.current.redo());
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (event.shiftKey && multiline) {
        const root = rootRef.current;
        const range = selectionRangeIn(root);
        if (range) {
          const caret = insertLineBreak(root, range);
          // A trailing <br> is invisible: add one more so the caret shows on the new line
          if (!caret.startContainer.childNodes[caret.startOffset] && root.lastChild?.nodeName === 'BR') {
            root.appendChild(document.createElement('br'));
          }
          const selected = window.getSelection();
          selected.removeAllRanges();
          selected.addRange(caret);
          commit();
        }
      } else if (!event.shiftKey) {
        onSubmit?.();
      }
    }
  }

  const keepSelection = (event) => event.preventDefault();
  const off = disabled || !selection.has;

  return (
    <div className={`rich-editor${multiline ? ' rich-editor--multiline' : ''} ${className}`}>
      <div className="rich-editor__toolbar" role="toolbar" aria-label={`${label ?? 'Text'} formatting`} aria-controls={id}>
        <button type="button" className="rich-editor__button" onMouseDown={keepSelection} onClick={() => restore(history.current.undo())} aria-label="Undo" disabled={disabled}>
          <UndoIcon size={18} />
        </button>
        <button type="button" className="rich-editor__button" onMouseDown={keepSelection} onClick={() => restore(history.current.redo())} aria-label="Redo" disabled={disabled}>
          <RedoIcon size={18} />
        </button>

        <select
          className="rich-editor__select"
          aria-label="Font size"
          disabled={off}
          value={selection.fontSize}
          onChange={(event) => apply((root, range) => setStyle(root, range, 'fontSize', event.target.value))}
        >
          <option value="">Size</option>
          {FONT_SIZES.map((size) => (
            <option key={size} value={`${size}px`}>{size}</option>
          ))}
        </select>

        <select
          className="rich-editor__select rich-editor__select--font"
          aria-label="Font"
          disabled={off}
          value={selection.fontFamily}
          onChange={(event) =>
            apply((root, range) => setStyle(root, range, 'fontFamily', event.target.value ? `"${event.target.value}"` : ''))
          }
        >
          <option value="">Font</option>
          {FONT_FAMILIES.map((family) => (
            <option key={family} value={family} style={{ fontFamily: `"${family}"` }}>{family}</option>
          ))}
        </select>

        <ColorButton
          label="Text color"
          glyph="A"
          value={selection.color}
          disabled={off}
          onPick={(color) => apply((root, range) => setStyle(root, range, 'color', color))}
        />
        <ColorButton
          label="Background color"
          glyph="A"
          background
          value={selection.backgroundColor}
          disabled={off}
          onPick={(color) => apply((root, range) => setStyle(root, range, 'backgroundColor', color))}
        />

        {FORMAT_BUTTONS.map(([format, text, style]) => (
          <button
            key={format}
            type="button"
            className="rich-editor__button"
            style={style}
            onMouseDown={keepSelection}
            onClick={() => apply((root, range) => toggleFormat(root, range, format))}
            aria-label={TAG_FORMATS[format].label}
            aria-pressed={Boolean(selection.active[format])}
            disabled={off}
          >
            {text}
          </button>
        ))}

        <button
          type="button"
          className="rich-editor__button"
          onMouseDown={keepSelection}
          onClick={() => apply(clearFormatting)}
          aria-label="Clear formatting"
          title="Clear formatting"
          disabled={off}
        >
          {/* One inline box, so the grid button doesn't stack T and x */}
          <span className="rich-editor__clear" aria-hidden="true">
            T<sub>x</sub>
          </span>
        </button>

        {onGifSelect && (
          <button
            type="button"
            className="rich-editor__button rich-editor__gif-button"
            onMouseDown={keepSelection}
            onClick={() => togglePicker('gif')}
            aria-label="GIF"
            aria-haspopup="dialog"
            aria-expanded={picker === 'gif'}
            disabled={disabled}
            data-expression-toggle
          >
            <span className="rich-editor__gif-badge" aria-hidden="true">GIF</span>
          </button>
        )}
        {emoji && (
          <button
            type="button"
            className="rich-editor__button rich-editor__emoji-button"
            onMouseDown={keepSelection}
            onClick={() => togglePicker('emoji')}
            aria-label="Emoji"
            aria-haspopup="dialog"
            aria-expanded={picker === 'emoji'}
            disabled={disabled}
            data-expression-toggle
          >
            <SmileIcon size={20} />
          </button>
        )}
      </div>

      {pickerOpen && onGifSelect && (
        <ExpressionPicker
          tab={picker}
          onTabChange={setPicker}
          customEmojis={customEmojis}
          placement={multiline ? 'top' : 'bottom'}
          onClose={closePicker}
          onEmoji={(choice) => {
            insertEmojiChoice(choice);
            setPicker(null);
          }}
          onGif={(gif) => {
            setPicker(null);
            onGifSelect(gif);
          }}
        />
      )}
      {pickerOpen && !onGifSelect && (
        <EmojiPicker
          customEmojis={customEmojis}
          placement={multiline ? 'top' : 'bottom'}
          onClose={closePicker}
          onSelect={(choice) => {
            insertEmojiChoice(choice);
            setPicker(null);
          }}
        />
      )}

      {suggestions.items.length > 0 && (
        <ul
          id={`${id}-emoji-suggestions`}
          className={`rich-editor__suggestions rich-editor__suggestions--${multiline ? 'top' : 'bottom'}`}
          role="listbox"
          aria-label={suggestions.items[0]?.kind === 'mention' ? 'Mention suggestions' : 'Emoji suggestions'}
        >
          {suggestions.items.map((item, index) => (
            <li
              key={item.id}
              id={`${id}-emoji-option-${index}`}
              role="option"
              aria-selected={index === suggestions.active}
              className={`rich-editor__suggestion${item.kind === 'mention' ? ' rich-editor__suggestion--mention' : ''}`}
              onMouseDown={(event) => {
                event.preventDefault();
                chooseSuggestion(item);
              }}
            >
              {item.kind === 'mention' && item.type === 'user' && (
                <>
                  <Avatar user={item.user} size={24} />
                  <span className="rich-editor__mention-name"><UserName user={item.user} /></span>
                </>
              )}
              {item.kind === 'mention' && item.type !== 'user' && (
                <>
                  <span className="rich-editor__mention-name">{item.label}</span>
                  <span className="rich-editor__mention-description">{item.description}</span>
                </>
              )}
              {item.kind !== 'mention' && (
                <>
                  <EmojiGlyph emoji={item.custom ? item : withSkinTone(item, getSkinTone())} size={22} />
                  <span>:{item.shortcodes[0]}:</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {pendingAtom && (
        <AtomForm
          type={pendingAtom.type}
          placement={multiline ? 'top' : 'bottom'}
          onInsert={insertPendingAtom}
          onCancel={() => {
            setPendingAtom(null);
            rootRef.current.focus();
          }}
        />
      )}

      <div
        id={id}
        ref={rootRef}
        className={`rich-editor__input${empty ? ' is-empty' : ''}`}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline={multiline}
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-disabled={disabled || undefined}
        data-placeholder={placeholder}
        aria-autocomplete={emoji || mentions ? 'list' : undefined}
        aria-controls={suggestions.items.length ? `${id}-emoji-suggestions` : undefined}
        aria-activedescendant={suggestions.items.length ? `${id}-emoji-option-${suggestions.active}` : undefined}
        spellCheck
        onInput={() => {
          commit({ typing: true });
          refreshSuggestions();
        }}
        onKeyDown={handleKeyDown}
        onPaste={(event) => {
          event.preventDefault();
          insertText(event.clipboardData.getData('text/plain'));
        }}
        onFocus={() => {
          loadEmoji();
          refreshSelection();
        }}
        onBlur={() => setSuggestions(NO_SUGGESTIONS)}
      />
    </div>
  );
}

// Color picker that applies the color when the picker is closed (not on every move)
function ColorButton({ label, glyph, value, background = false, disabled, onPick }) {
  const inputRef = useRef(null);
  const hex = toHex(value);

  useEffect(() => {
    const input = inputRef.current;
    const handleChange = () => onPick(input.value);
    input.addEventListener('change', handleChange);
    return () => input.removeEventListener('change', handleChange);
  }, [onPick]);

  return (
    <label
      className={`rich-editor__color${background ? ' rich-editor__color--background' : ''}${disabled ? ' is-disabled' : ''}`}
      title={label}
    >
      <span aria-hidden="true" style={background ? { backgroundColor: hex ?? undefined } : { color: hex ?? undefined }}>
        {glyph}
      </span>
      <input ref={inputRef} type="color" aria-label={label} disabled={disabled} defaultValue={hex ?? (background ? '#2ee62e' : '#ff4d4d')} />
    </label>
  );
}
