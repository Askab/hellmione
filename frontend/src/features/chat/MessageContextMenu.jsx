import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PencilIcon, TrashIcon } from '../../components/icons';
import ReactionEmoji from './ReactionEmoji';
import './MessageContextMenu.css';

const MARGIN = 8;

const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4h6l-1 6 4 3v2H6v-2l4-3-1-6Z" />
    <path d="M12 15v6" />
  </svg>
);

const ReplyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 6 6v4" />
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);

// Right-click menu of a message: quick reactions, Edit, Reply, Pin, Copy, Delete.
// Opens at `position` ({ x, y } in viewport pixels) and stays inside the window.
export default function MessageContextMenu({ message, position, quickEmojis, onClose, onReact, onEdit, onReply, onPin, onCopy, onDelete }) {
  const menuRef = useRef(null);
  const [placement, setPlacement] = useState({ left: position.x, top: position.y, visible: false });

  // Measure, then keep the menu inside the viewport
  useLayoutEffect(() => {
    const { width, height } = menuRef.current.getBoundingClientRect();
    const left = Math.max(MARGIN, Math.min(position.x, window.innerWidth - width - MARGIN));
    const top = position.y + height + MARGIN > window.innerHeight
      ? Math.max(MARGIN, position.y - height)
      : position.y;
    setPlacement({ left, top, visible: true });
  }, [position]);

  useEffect(() => {
    menuRef.current.querySelector('[role="menuitem"]')?.focus();

    const close = () => onClose();
    function handlePointer(event) {
      if (!menuRef.current?.contains(event.target)) onClose();
    }
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    document.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
      document.removeEventListener('scroll', close, true);
    };
  }, [onClose]);

  // ↑/↓ move between menu items, ←/→ within the reaction row
  function handleKeyDown(event) {
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    const inRow = document.activeElement?.closest('.message-menu__reactions');
    const firstItem = items.findIndex((item) => !item.closest('.message-menu__reactions'));

    let next = null;
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      onClose();
      return;
    } else if (event.key === 'ArrowDown') {
      next = inRow ? firstItem : (index + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
      next = index <= firstItem ? 0 : index - 1;
    } else if (inRow && event.key === 'ArrowRight') {
      next = Math.min(index + 1, firstItem - 1);
    } else if (inRow && event.key === 'ArrowLeft') {
      next = Math.max(index - 1, 0);
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = items.length - 1;
    }

    if (next !== null) {
      event.preventDefault();
      items[next]?.focus();
    }
  }

  const run = (action) => () => {
    onClose();
    action(message);
  };

  return (
    <div
      ref={menuRef}
      className="message-menu"
      role="menu"
      aria-label="Message actions"
      style={{ left: placement.left, top: placement.top, visibility: placement.visible ? 'visible' : 'hidden' }}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="message-menu__reactions" role="group" aria-label="Quick reactions">
        {quickEmojis.map((emoji) => {
          const mine = message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.me);
          return (
            <button
              key={emoji}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={`message-menu__reaction${mine ? ' is-mine' : ''}`}
              aria-label={mine ? `Remove ${emoji} reaction` : `React with ${emoji}`}
              onClick={() => {
                onClose();
                onReact(message, emoji);
              }}
            >
              <ReactionEmoji emoji={emoji} size={24} />
            </button>
          );
        })}
      </div>

      <div className="message-menu__separator" role="separator" />

      {message.is_own && (
        <button type="button" role="menuitem" tabIndex={-1} className="message-menu__item" onClick={run(onEdit)}>
          <PencilIcon size={20} /> Edit Message
        </button>
      )}
      <button type="button" role="menuitem" tabIndex={-1} className="message-menu__item" onClick={run(onReply)}>
        <ReplyIcon /> Reply
      </button>
      <button type="button" role="menuitem" tabIndex={-1} className="message-menu__item" onClick={run(onPin)}>
        <PinIcon /> {message.pinned ? 'Unpin Message' : 'Pin Message'}
      </button>
      <button type="button" role="menuitem" tabIndex={-1} className="message-menu__item" onClick={run(onCopy)}>
        <CopyIcon /> Copy Text
      </button>
      {message.is_own && (
        <>
          <div className="message-menu__separator" role="separator" />
          <button type="button" role="menuitem" tabIndex={-1} className="message-menu__item message-menu__item--danger" onClick={run(onDelete)}>
            <TrashIcon size={20} /> Delete Message
          </button>
        </>
      )}
    </div>
  );
}
