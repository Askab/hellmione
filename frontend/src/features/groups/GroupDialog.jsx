import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/icons';
import './GroupModals.css';

// Modal frame of the group windows: title, close button, Escape / backdrop closes
export default function GroupDialog({ title, onClose, wide = false, children }) {
  const dialogRef = useRef(null);
  const [previousFocus] = useState(() => document.activeElement);

  useEffect(() => {
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, [previousFocus]);

  return createPortal(
    <div
      className="group-dialog__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`group-dialog${wide ? ' group-dialog--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
      >
        <header className="group-dialog__header">
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" title="Close (Esc)">
            <CloseIcon size={20} />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}
