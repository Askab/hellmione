import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, FolderIcon, ImageIcon } from '../../../components/icons';
import FilesSection from './FilesSection';
import GallerySection from './GallerySection';
import { useGroupFiles } from './useGroupFiles';
import './GroupFilesModal.css';

const SECTIONS = [
  { id: 'files', label: 'Files', Icon: FolderIcon },
  { id: 'gallery', label: 'Gallery', Icon: ImageIcon },
];

// Files window of a conversation (like the settings): a sidebar with "Files" (searchable,
// filterable, sortable list) and "Gallery" (the images). Escape or the backdrop closes it.
export default function GroupFilesModal({ groupId, groupName, onClose, initialSection = 'files', useFiles = useGroupFiles }) {
  const [section, setSection] = useState(initialSection);
  const dialogRef = useRef(null);
  // Taken while rendering, before the section focuses its first control
  const [previousFocus] = useState(() => document.activeElement);
  const current = SECTIONS.find((item) => item.id === section) ?? SECTIONS[0];

  useEffect(() => {
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, [previousFocus]);

  return createPortal(
    <div
      className="files-modal__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="files-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="files-modal-title"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
      >
        <header className="files-modal__header">
          <h2 id="files-modal-title">
            {current.label} <span className="files-modal__group">{groupName}</span>
          </h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" title="Close (Esc)">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="files-modal__layout">
          <nav className="files-nav" aria-label="Files window sections">
            {SECTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`files-nav__link${section === id ? ' active' : ''}`}
                aria-current={section === id ? 'page' : undefined}
                onClick={() => setSection(id)}
              >
                <Icon size={22} />
                {label}
              </button>
            ))}
          </nav>

          <section className="files-modal__content" aria-label={current.label}>
            {section === 'files' ? <FilesSection groupId={groupId} useFiles={useFiles} /> : <GallerySection groupId={groupId} useFiles={useFiles} />}
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
