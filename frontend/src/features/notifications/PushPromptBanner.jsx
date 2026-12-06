import { useState } from 'react';
import { CloseIcon } from '../../components/icons';
import { usePushNotifications } from './usePushNotifications';
import './notifications.css';

const DISMISSED = 'hellmione.push.promptDismissed';

const dismissedBefore = () => {
  try {
    return window.localStorage.getItem(DISMISSED) === '1';
  } catch {
    return false;
  }
};

// Offers desktop notifications once (until enabled, blocked or dismissed)
export default function PushPromptBanner({ usePush = usePushNotifications }) {
  const push = usePush();
  const [dismissed, setDismissed] = useState(dismissedBefore);

  if (dismissed || push.status !== 'ready' || push.subscribed || push.permission === 'denied') return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED, '1');
    } catch {
      // Asked again next time
    }
  };

  return (
    <div className="push-banner" role="region" aria-label="Desktop notifications">
      <span>Get desktop notifications about new messages?</span>
      <button type="button" className="push-banner__enable" onClick={push.enable} disabled={push.busy}>
        Enable notifications
      </button>
      <button type="button" className="icon-button push-banner__close" onClick={dismiss} aria-label="Not now" title="Not now">
        <CloseIcon size={16} />
      </button>
    </div>
  );
}
