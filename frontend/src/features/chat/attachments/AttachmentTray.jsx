import { CloseIcon, FileIcon } from '../../../components/icons';
import { formatBytes } from './attachmentTypes';
import './attachments.css';

// Files attached in the composer, uploading right away (progress, retry, remove)
export default function AttachmentTray({ items, onRemove, onRetry }) {
  if (items.length === 0) return null;

  return (
    <ul className="attachment-tray" aria-label="Attachments">
      {items.map((item) => (
        <li key={item.key} className={`attachment-tray__item is-${item.status}`}>
          {item.previewUrl ? (
            <img src={item.previewUrl} alt="" className="attachment-tray__thumb" />
          ) : (
            <span className="attachment-tray__thumb attachment-tray__thumb--icon" aria-hidden="true">
              <FileIcon size={28} />
              <span>{item.name.split('.').pop()}</span>
            </span>
          )}
          <span className="attachment-tray__name" title={item.name}>{item.name}</span>
          <span className="attachment-tray__meta">
            {item.status === 'error' ? (
              <>
                <span className="attachment-tray__error" role="alert">{item.error}</span>{' '}
                <button type="button" className="link-button" onClick={() => onRetry(item.key)}>Retry</button>
              </>
            ) : (
              formatBytes(item.size)
            )}
          </span>
          {item.status === 'uploading' && (
            <progress className="attachment-tray__progress" max={1} value={item.progress} aria-label={`Uploading ${item.name}`} />
          )}
          <button
            type="button"
            className="attachment-tray__remove"
            onClick={() => onRemove(item.key)}
            aria-label={`Remove ${item.name}`}
            title="Remove"
          >
            <CloseIcon size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}
