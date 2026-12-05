import { useState } from 'react';
import './Avatar.css';

// Profile picture with optional decorative border and online dot.
// `borderUrl` overrides the user's border (used for the border picker preview).
// Missing images fall back to the user's initial / no border.
export default function Avatar({ user, size = 44, borderUrl, showStatus = false, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const [failedBorder, setFailedBorder] = useState(null);

  const border = borderUrl === undefined ? user?.border?.url : borderUrl;
  const avatarUrl = user?.avatar_url;
  const initial = user?.name?.trim()?.[0]?.toUpperCase() ?? '?';

  return (
    <span
      className={`avatar ${className}`}
      style={{ '--avatar-size': `${size}px` }}
    >
      {avatarUrl && avatarUrl !== failedUrl ? (
        <img className="avatar__image" src={avatarUrl} alt="" onError={() => setFailedUrl(avatarUrl)} />
      ) : (
        <span className="avatar__fallback" aria-hidden="true">{initial}</span>
      )}
      {border && border !== failedBorder && (
        <img className="avatar__border" src={border} alt="" onError={() => setFailedBorder(border)} />
      )}
      {showStatus && <span className="avatar__status" aria-hidden="true" />}
    </span>
  );
}
