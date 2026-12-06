import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FileTypeIcon from '../../../components/FileTypeIcon';
import { ChevronDownIcon, CloseIcon, SearchIcon } from '../../../components/icons';
import { downloadUrl } from '../../../api/attachments';
import { formatDateTime } from '../../../utils/time';
import { formatBytes } from '../attachments/attachmentTypes';
import { DEFAULT_SORT, EMPTY_FILTERS, useGroupFiles } from './useGroupFiles';
import './GroupFilesModal.css';

const COLUMNS = [
  // first click: names A→Z, sizes and dates largest/newest first
  { key: 'name', label: 'Name', firstDirection: 'asc' },
  { key: 'size', label: 'Size', firstDirection: 'desc' },
  { key: 'date', label: 'Uploaded', firstDirection: 'desc' },
  { key: 'uploader', label: 'By', firstDirection: 'asc' },
];

// "Files" window of a conversation: every file sent in it, searchable by name, filterable by
// type, uploader and date, sortable by the column headers. Escape or the backdrop closes it.
export default function GroupFilesModal({ groupId, groupName, onClose, useFiles = useGroupFiles }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [order, setOrder] = useState(DEFAULT_SORT);
  const files = useFiles(groupId, { ...filters, ...order });
  const searchRef = useRef(null);
  const filtered = Object.entries(filters).some(([, value]) => value !== '');

  useEffect(() => {
    const previousFocus = document.activeElement;
    searchRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, []);

  const set = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));

  // Same column: flip the direction; another column: its natural first direction
  const sortBy = (column) =>
    setOrder((current) =>
      current.sort === column.key
        ? { sort: column.key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { sort: column.key, direction: column.firstDirection },
    );

  return createPortal(
    <div
      className="files-modal__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="files-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="files-modal-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
      >
        <header className="files-modal__header">
          <h2 id="files-modal-title">
            Files <span className="files-modal__group">{groupName}</span>
          </h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" title="Close (Esc)">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="files-modal__filters">
          <label className="files-modal__search">
            <SearchIcon size={18} />
            <span className="sr-only">Search files</span>
            <input ref={searchRef} type="search" placeholder="Search by name" value={filters.q} onChange={set('q')} maxLength={100} />
          </label>
          <label>
            <span className="files-modal__label">Type</span>
            <select value={filters.ext} onChange={set('ext')}>
              <option value="">All types</option>
              {files.facets.extensions.map((ext) => (
                <option key={ext} value={ext}>.{ext}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="files-modal__label">Uploaded by</span>
            <select value={filters.uploader_id} onChange={set('uploader_id')}>
              <option value="">Anyone</option>
              {files.facets.uploaders.map((uploader) => (
                <option key={uploader.id} value={uploader.id}>{uploader.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="files-modal__label">From</span>
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} />
          </label>
          <label>
            <span className="files-modal__label">To</span>
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} />
          </label>
          {filtered && (
            <button type="button" className="link-button files-modal__clear" onClick={() => setFilters(EMPTY_FILTERS)}>
              Clear filters
            </button>
          )}
        </div>

        <div className="files-modal__body" aria-busy={files.status === 'loading'}>
          {files.status === 'error' && <p className="files-modal__hint" role="alert">The files could not be loaded.</p>}
          {files.status === 'ready' && files.files.length === 0 && (
            <p className="files-modal__hint">{filtered ? 'No files match the filters.' : 'No files have been sent here yet.'}</p>
          )}
          {files.status === 'loading' && files.files.length === 0 && <p className="files-modal__hint" role="status">Loading files…</p>}

          {files.files.length > 0 && (
            <table className="files-modal__table">
              <thead>
                <tr>
                  {COLUMNS.map((column) => {
                    const active = order.sort === column.key;
                    return (
                      <th
                        key={column.key}
                        scope="col"
                        aria-sort={active ? (order.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                      >
                        <button
                          type="button"
                          className={`files-modal__sort${active ? ` is-active is-${order.direction}` : ''}`}
                          onClick={() => sortBy(column)}
                        >
                          {column.label}
                          <ChevronDownIcon size={14} />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {files.files.map((file) => (
                  <tr key={file.cursor}>
                    <td>
                      <span className="files-modal__name">
                        <FileTypeIcon ext={file.ext} size={32} />
                        <a href={downloadUrl(file.url)} title={`Download ${file.name}`}>{file.name}</a>
                      </span>
                    </td>
                    <td className="files-modal__muted">{formatBytes(file.size)}</td>
                    <td className="files-modal__muted">
                      <time dateTime={file.uploaded_at}>{formatDateTime(file.uploaded_at)}</time>
                    </td>
                    <td>{file.uploader?.name ?? 'Unknown'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {files.hasMore && (
            <button type="button" className="files-modal__more" onClick={files.loadMore} disabled={files.loadingMore}>
              {files.loadingMore ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
