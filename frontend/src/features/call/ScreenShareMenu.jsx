import { useEffect, useRef } from 'react';
import { SCREEN_QUALITIES } from './rtc/mediaPresets';

// Quality picker shown before the browser's own screen picker
export default function ScreenShareMenu({ onPick, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.querySelector('button')?.focus();
    const handlePointer = (event) => {
      if (!ref.current?.contains(event.target)) onClose();
    };
    document.addEventListener('pointerdown', handlePointer);
    return () => document.removeEventListener('pointerdown', handlePointer);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="screen-share-menu"
      role="menu"
      aria-label="Share your screen"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <p className="screen-share-menu__title">Stream quality</p>
      {Object.entries(SCREEN_QUALITIES).map(([key, preset]) => (
        <button key={key} type="button" role="menuitem" onClick={() => onPick(key)}>
          {preset.label}
        </button>
      ))}
      <p className="screen-share-menu__hint">Sound is shared in Chrome and Edge (tick “Share audio”).</p>
    </div>
  );
}
