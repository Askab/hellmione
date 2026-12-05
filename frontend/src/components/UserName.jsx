import { sanitizeInlineHtml } from '../utils/sanitizeHtml';

// A user's display name with their formatting (`html_name`), sanitized.
export default function UserName({ user, className }) {
  if (!user) return null;

  if (!user.html_name) {
    return <span className={className}>{user.name}</span>;
  }

  return (
    <span
      className={className}
      // Sanitized with the same allowlist as the backend
      dangerouslySetInnerHTML={{ __html: sanitizeInlineHtml(user.html_name) }}
    />
  );
}
