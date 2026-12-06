import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, DownloadIcon } from '../../../components/icons';
import { downloadUrl } from '../../../api/attachments';

// Full-screen image viewer of a message's images: arrows/keys to step, Escape closes
export default function ImageViewer({ images, startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const closeRef = useRef(null);
  const image = images[index];
  const many = images.length > 1;

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, []);

  const step = (delta) => setIndex((current) => (current + delta + images.length) % images.length);

  return createPortal(
    <div
      className="image-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={image.name}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        // Only the viewer closes (not a dialog it was opened from: React events bubble through portals)
        event.stopPropagation();
        if (event.key === 'Escape') onClose();
        else if (event.key === 'ArrowLeft' && many) step(-1);
        else if (event.key === 'ArrowRight' && many) step(1);
      }}
    >
      <div className="image-viewer__bar">
        <span className="image-viewer__name">{image.name}</span>
        {many && <span className="image-viewer__count">{index + 1} / {images.length}</span>}
        <a className="image-viewer__button" href={downloadUrl(image.url)} aria-label="Download" title="Download">
          <DownloadIcon size={20} />
        </a>
        <button ref={closeRef} type="button" className="image-viewer__button" onClick={onClose} aria-label="Close" title="Close (Esc)">
          <CloseIcon size={20} />
        </button>
      </div>
      {many && (
        <button type="button" className="image-viewer__nav is-prev" onClick={() => step(-1)} aria-label="Previous image">
          <ChevronLeftIcon size={32} />
        </button>
      )}
      <img className="image-viewer__image" src={image.url} alt={image.name} />
      {many && (
        <button type="button" className="image-viewer__nav is-next" onClick={() => step(1)} aria-label="Next image">
          <ChevronRightIcon size={32} />
        </button>
      )}
    </div>,
    document.body,
  );
}
