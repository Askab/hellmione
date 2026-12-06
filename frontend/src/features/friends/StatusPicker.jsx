import { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon } from '../../components/icons';
import { CHOOSABLE_STATUSES } from './friendStatuses';

// "(Available) ▾" next to my name: choose how others see me
export default function StatusPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const current = CHOOSABLE_STATUSES.find((status) => status.id === value) ?? CHOOSABLE_STATUSES[0];

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => !rootRef.current?.contains(event.target) && setOpen(false);
    // The menu is placed where the button was: close it when the window changes
    const closeOnResize = () => setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('resize', closeOnResize);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('resize', closeOnResize);
    };
  }, [open]);

  return (
    <div className="status-picker" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="status-picker__button"
        onClick={() => {
          // Fixed to the viewport: the nameplate card around it clips its overflow
          const rect = buttonRef.current?.getBoundingClientRect();
          setPosition(rect ? { left: rect.left, top: rect.bottom + 4 } : null);
          setOpen((value) => !value);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`My status: ${current.label}`}
      >
        <span className="status-dot" style={{ background: current.color }} aria-hidden="true" />
        ({current.label})
        <ChevronDownIcon size={14} />
      </button>
      {open && (
        <ul
          className="status-picker__menu"
          style={position ?? undefined}
          role="listbox"
          aria-label="Choose your status"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              setOpen(false);
            }
          }}
        >
          {CHOOSABLE_STATUSES.map((status) => (
            <li key={status.id} role="option" aria-selected={status.id === current.id}>
              <button
                type="button"
                autoFocus={status.id === current.id}
                onClick={() => {
                  setOpen(false);
                  if (status.id !== current.id) onChange(status.id);
                }}
              >
                <span className="status-dot" style={{ background: status.color }} aria-hidden="true" />
                {status.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
