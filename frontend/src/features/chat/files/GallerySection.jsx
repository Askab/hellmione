import { useEffect, useRef, useState } from 'react';
import { formatDateTime } from '../../../utils/time';
import ImageViewer from '../attachments/ImageViewer';
import { DEFAULT_SORT, EMPTY_FILTERS, useGroupFiles } from './useGroupFiles';

const IMAGES = { ...EMPTY_FILTERS, ...DEFAULT_SORT, kind: 'image' };

// "Gallery" page of the Files window: the images sent in the conversation, newest first.
// Click one to open it in the image viewer (arrows step through the loaded images).
export default function GallerySection({ groupId, useFiles = useGroupFiles }) {
  const images = useFiles(groupId, IMAGES);
  const [viewing, setViewing] = useState(null);
  const firstRef = useRef(null);
  const hasImages = images.files.length > 0;

  useEffect(() => {
    if (hasImages) firstRef.current?.focus();
  }, [hasImages]);

  return (
    <div className="files-modal__body files-gallery" aria-busy={images.status === 'loading'}>
      {images.status === 'error' && <p className="files-modal__hint" role="alert">The images could not be loaded.</p>}
      {images.status === 'loading' && !hasImages && <p className="files-modal__hint" role="status">Loading images…</p>}
      {images.status === 'ready' && !hasImages && <p className="files-modal__hint">No images have been sent here yet.</p>}

      {hasImages && (
        <ul className="files-gallery__grid" aria-label="Images">
          {images.files.map((image, index) => (
            <li key={image.cursor}>
              <button
                ref={index === 0 ? firstRef : undefined}
                type="button"
                className="files-gallery__item"
                onClick={() => setViewing(index)}
                aria-label={`Open ${image.name}`}
                title={`${image.name}\n${image.uploader?.name ?? 'Unknown'} · ${formatDateTime(image.uploaded_at)}`}
              >
                <img src={image.url} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {images.hasMore && (
        <button type="button" className="files-modal__more" onClick={images.loadMore} disabled={images.loadingMore}>
          {images.loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}

      {viewing !== null && <ImageViewer images={images.files} startIndex={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
