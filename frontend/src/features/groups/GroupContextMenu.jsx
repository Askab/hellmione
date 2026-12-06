import { useEffect, useRef } from 'react';
import { MUTE_OPTIONS } from './groupOptions';

// Right-click menu of a conversation in the list (like Discord): mark as read, pin, mute, leave
export default function GroupContextMenu({ group, position, onClose, onMarkRead, onPin, onMute, onLeave }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.querySelector('button')?.focus();
    const close = (event) => !ref.current?.contains(event.target) && onClose();
    const key = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const item = (label, action, className = '') => (
    <li role="none">
      <button
        type="button"
        role="menuitem"
        className={className}
        onClick={() => {
          onClose();
          action();
        }}
      >
        {label}
      </button>
    </li>
  );

  return (
    <ul ref={ref} className="group-menu" role="menu" aria-label={`Actions for ${group.name}`} style={{ left: position.x, top: position.y }}>
      {group.unread_count > 0 && item('Mark as read', onMarkRead)}
      {item(group.pinned ? 'Unpin from top' : 'Pin to top', () => onPin(!group.pinned))}
      {group.muted ? (
        item('Unmute', () => onMute(0))
      ) : (
        <>
          <li role="presentation" className="group-menu__heading">Mute</li>
          {MUTE_OPTIONS.map((option) => (
            <li role="none" key={option.label}>
              <button
                type="button"
                role="menuitem"
                className="group-menu__sub"
                onClick={() => {
                  onClose();
                  onMute(option.minutes);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </>
      )}
      {group.type === 'group' && item('Leave group', onLeave, 'is-danger')}
    </ul>
  );
}
