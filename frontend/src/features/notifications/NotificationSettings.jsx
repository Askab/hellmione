import { BellIcon } from '../../components/icons';
import { usePushNotifications } from './usePushNotifications';
import './notifications.css';

// Settings → Notifications: desktop notifications of this device
export default function NotificationSettings({ usePush = usePushNotifications }) {
  const push = usePush();

  return (
    <div className="settings-page notification-settings">
      <div className="settings-page__header">
        <BellIcon />
        <div>
          <h3>Notifications</h3>
          <p>Desktop notifications about new messages and mentions.</p>
        </div>
      </div>

      {push.status === 'loading' && <p role="status">Checking this device…</p>}
      {push.status === 'unsupported' && <p>This browser can't show desktop notifications.</p>}
      {push.status === 'unavailable' && <p>Desktop notifications are not set up on the server yet.</p>}

      {push.status === 'ready' && (
        <>
          <label className="notification-settings__toggle">
            <input
              type="checkbox"
              role="switch"
              checked={push.subscribed}
              disabled={push.busy || push.permission === 'denied'}
              onChange={(event) => (event.target.checked ? push.enable() : push.disable())}
            />
            <span>
              <strong>Desktop notifications on this device</strong>
              <small>Shown while Hellmione isn't the window you are looking at.</small>
            </span>
          </label>
          {push.permission === 'denied' && (
            <p className="notification-settings__hint" role="alert">
              Notifications are blocked for this site. Allow them in your browser (the icon left of the address), then
              reload the page.
            </p>
          )}
          {push.error && push.permission !== 'denied' && <p className="notification-settings__hint" role="alert">{push.error}</p>}
        </>
      )}

      <h3>What you get notified about</h3>
      <ul className="notification-settings__rules">
        <li>New messages in your conversations.</li>
        <li>Muted conversations: only when you are mentioned.</li>
        <li>While your status is <strong>Busy</strong>: nothing.</li>
      </ul>
    </div>
  );
}
