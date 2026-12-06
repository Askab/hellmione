import { useEffect, useRef } from 'react';
import EmojiPicker from '../emoji/EmojiPicker';
import GifPicker from '../gifs/GifPicker';
import './ExpressionPicker.css';

const TABS = [
  { id: 'gif', label: 'GIFs' },
  { id: 'emoji', label: 'Emoji' },
];

// Discord-like popover of the message box with GIFs and Emoji tabs. The GIF button opens it on
// the GIFs tab, the emoji button on the Emoji tab (`tab` / `onTabChange`: controlled by the
// editor, so a click on the other button just switches tabs). Closes on outside click and Escape.
export default function ExpressionPicker({ tab = 'gif', onTabChange, customEmojis = [], onGif, onEmoji, onClose, placement = 'top' }) {
  const rootRef = useRef(null);

  useEffect(() => {
    function handlePointer(event) {
      // The opening buttons toggle it themselves
      if (!rootRef.current?.contains(event.target) && !event.target.closest?.('[data-expression-toggle]')) onClose();
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [onClose]);

  return (
    <div
      ref={rootRef}
      className={`expression-picker expression-picker--${placement}`}
      role="dialog"
      aria-label="Expression picker"
      onMouseDown={(event) => {
        // Keep the editor selection while clicking inside
        if (event.target.tagName !== 'INPUT') event.preventDefault();
      }}
    >
      <div className="expression-picker__tabs" role="tablist" aria-label="Expressions">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`expression-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`expression-panel-${id}`}
            className={`expression-picker__tab${tab === id ? ' is-active' : ''}`}
            onClick={() => onTabChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="expression-picker__panel" role="tabpanel" id={`expression-panel-${tab}`} aria-labelledby={`expression-tab-${tab}`}>
        {tab === 'gif' ? (
          <GifPicker onSelect={onGif} />
        ) : (
          <EmojiPicker embedded customEmojis={customEmojis} onSelect={onEmoji} onClose={onClose} />
        )}
      </div>
    </div>
  );
}
