import { DownloadIcon, FileIcon } from '../../../components/icons';
import { downloadUrl } from '../../../api/attachments';
import { formatBytes } from './attachmentTypes';

// Any other file: icon, name, size and download
export default function FileCard({ file }) {
  return (
    <div className="file-card">
      <FileIcon size={32} />
      <span className="file-card__text">
        <a className="file-card__name" href={downloadUrl(file.url)} title={file.name}>{file.name}</a>
        <span className="file-card__size">{formatBytes(file.size)}</span>
      </span>
      <a className="attachment__icon-button" href={downloadUrl(file.url)} aria-label={`Download ${file.name}`} title="Download">
        <DownloadIcon size={18} />
      </a>
    </div>
  );
}
