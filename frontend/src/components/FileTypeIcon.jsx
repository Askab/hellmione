import { fileTypeGroup } from './fileTypes';
import './FileTypeIcon.css';

// A small document shape with the extension on a coloured band
export default function FileTypeIcon({ ext = '', size = 36 }) {
  const label = (ext || '?').toUpperCase().slice(0, 4);
  return (
    <span
      className={`file-type-icon file-type-icon--${fileTypeGroup(ext)}`}
      style={{ '--size': `${size}px` }}
      aria-hidden="true"
    >
      <span className="file-type-icon__label">{label}</span>
    </span>
  );
}
