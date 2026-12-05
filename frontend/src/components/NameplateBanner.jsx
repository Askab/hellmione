import './NameplateBanner.css';

// Discord-like nameplate: the user's banner image behind their name.
// Without a nameplate it just renders the content.
export default function NameplateBanner({ url, children, className = '' }) {
  return (
    <div
      className={`nameplate${url ? ' nameplate--has-image' : ''} ${className}`}
      style={url ? { '--nameplate-image': `url("${encodeURI(url)}")` } : undefined}
      data-testid="nameplate"
    >
      <div className="nameplate__content">{children}</div>
    </div>
  );
}
