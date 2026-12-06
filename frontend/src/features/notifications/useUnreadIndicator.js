import { useEffect } from 'react';
import { setFaviconBadge } from './faviconBadge';
import { BASE_TITLE, titleFor, unreadSummary } from './unreadSummary';

// Keeps the tab title ("(3) Hellmione") and the favicon badge in step with the unread messages
export function useUnreadIndicator(groups, { setBadge = setFaviconBadge } = {}) {
  const { count, dot } = unreadSummary(groups);

  useEffect(() => {
    document.title = titleFor({ count, dot });
    setBadge({ count, dot }).catch?.(() => {});
  }, [count, dot, setBadge]);

  // Logging out: back to the plain title and icon
  useEffect(
    () => () => {
      document.title = BASE_TITLE;
      setBadge({ count: 0, dot: false })?.catch?.(() => {});
    },
    [setBadge],
  );
}
