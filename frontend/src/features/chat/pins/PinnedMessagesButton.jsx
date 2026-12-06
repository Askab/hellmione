import { useEffect, useRef, useState } from 'react';
import { CloseIcon, PinIcon } from '../../../components/icons';
import { formatDateTime } from '../../../utils/time';
import MessagePreview from '../MessagePreview';
import { usePinnedMessages } from './usePinnedMessages';
import './PinnedMessages.css';

// Chat header button with the conversation's pinned messages in a dropdown (like Discord):
// Jump goes to the message, × unpins it. Escape or a click outside closes it.
export default function PinnedMessagesButton({ groupId, onJump, onUnpin, usePins = usePinnedMessages }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const pins = usePins(groupId, open);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const unpin = async (message) => {
    if (!window.confirm('Unpin this message?')) return;
    setError('');
    try {
      await onUnpin(message);
      pins.removeLocally(message.id);
    } catch {
      setError('Could not unpin the message.');
    }
  };

  return (
    <div className="pins" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`square-button chat-header__pins${open ? ' is-open' : ''}`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Pinned messages"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Pinned messages"
      >
        <PinIcon />
      </button>

      {open && (
        <section className="pins__popover" role="dialog" aria-label="Pinned messages">
          <header className="pins__header">
            <h2>Pinned Messages</h2>
          </header>
          <div className="pins__body">
            {error && <p className="pins__hint" role="alert">{error}</p>}
            {pins.status === 'loading' && pins.messages.length === 0 && <p className="pins__hint" role="status">Loading…</p>}
            {pins.status === 'error' && <p className="pins__hint" role="alert">The pinned messages could not be loaded.</p>}
            {pins.status === 'ready' && pins.messages.length === 0 && (
              <div className="pins__empty">
                <PinIcon size={36} />
                <p>This conversation has no pinned messages yet.</p>
                <p className="pins__tip">Right-click a message and choose <strong>Pin</strong>.</p>
              </div>
            )}
            {pins.messages.length > 0 && (
              <ol className="pins__list">
                {pins.messages.map((message) => (
                  <li key={message.id} className="pinned-message">
                    <div className="pinned-message__main">
                      <MessagePreview message={message} />
                    </div>
                    {message.pinned_by && (
                      <p className="pinned-message__by">
                        Pinned by {message.pinned_by.name}
                        {message.pinned_at && (
                          <>
                            {' · '}
                            <time dateTime={message.pinned_at}>{formatDateTime(message.pinned_at)}</time>
                          </>
                        )}
                      </p>
                    )}
                    <div className="pinned-message__actions">
                      <button
                        type="button"
                        className="pinned-message__jump"
                        onClick={() => {
                          setOpen(false);
                          onJump(message);
                        }}
                        aria-label={`Jump to the message of ${message.author?.name ?? 'Unknown'}`}
                      >
                        Jump
                      </button>
                      <button
                        type="button"
                        className="pinned-message__unpin"
                        onClick={() => unpin(message)}
                        aria-label={`Unpin the message of ${message.author?.name ?? 'Unknown'}`}
                        title="Unpin"
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
