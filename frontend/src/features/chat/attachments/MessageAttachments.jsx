import { useState } from 'react';
import { CloseIcon } from '../../../components/icons';
import AudioPlayer from './AudioPlayer';
import FileCard from './FileCard';
import ImageViewer from './ImageViewer';
import TextPreview from './TextPreview';
import './attachments.css';

// The files of a message, shown like Discord: image grid (opens the viewer), video and
// audio players, text/code previews, file cards. `onRemove(file)` for own messages.
export default function MessageAttachments({ files, onRemove }) {
  const [viewing, setViewing] = useState(null); // index in images
  if (!files?.length) return null;

  const images = files.filter((file) => file.kind === 'image');
  const others = files.filter((file) => file.kind !== 'image');

  const removeButton = (file) =>
    onRemove && (
      <button type="button" className="attachment__remove" onClick={() => onRemove(file)} aria-label={`Delete ${file.name}`} title="Delete attachment">
        <CloseIcon size={14} />
      </button>
    );

  return (
    <div className="message-attachments">
      {images.length > 0 && (
        <ul className={`attachment-grid attachment-grid--${Math.min(images.length, 3)}`} aria-label="Images">
          {images.map((file, index) => (
            <li key={file.id} className="attachment">
              <button type="button" className="attachment-grid__open" onClick={() => setViewing(index)} aria-label={`Open ${file.name}`}>
                <img src={file.url} alt={file.name} loading="lazy" />
              </button>
              {removeButton(file)}
            </li>
          ))}
        </ul>
      )}

      {others.map((file) => (
        <div key={file.id} className="attachment">
          {file.kind === 'video' && (
            // eslint-disable-next-line jsx-a11y/media-has-caption -- user videos have no captions
            <video className="attachment-video" src={file.url} controls preload="metadata" aria-label={file.name} />
          )}
          {file.kind === 'audio' && <AudioPlayer file={file} />}
          {file.kind === 'text' && <TextPreview file={file} />}
          {file.kind === 'file' && <FileCard file={file} />}
          {removeButton(file)}
        </div>
      ))}

      {viewing !== null && <ImageViewer images={images} startIndex={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
