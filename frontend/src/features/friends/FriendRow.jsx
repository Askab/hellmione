import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import { CloseIcon } from '../../components/icons';
import { statusOf } from '../chat/statuses';

// One contact, MSN style: status dot, name, (Status) – personal message, on the nameplate.
// Friends: double click / Enter opens the conversation, right click / Menu key the menu.
// Requests: Accept/Decline or Cancel buttons.
export default function FriendRow({ friend, kind = 'friend', onOpen, onMenu, onAccept, onDecline, onCancel }) {
  const status = statusOf(friend.status_id);
  const isFriend = kind === 'friend';

  return (
    <li
      className={`friend-row${status.online ? '' : ' is-offline'}`}
      tabIndex={isFriend ? 0 : undefined}
      aria-label={isFriend ? `${friend.name}, ${status.label}${friend.status_text ? `: ${friend.status_text}` : ''}` : undefined}
      onDoubleClick={isFriend ? () => onOpen(friend) : undefined}
      onKeyDown={
        isFriend
          ? (event) => {
              if (event.key === 'Enter') onOpen(friend);
              else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                event.preventDefault();
                const rect = event.currentTarget.getBoundingClientRect();
                onMenu(friend, { x: rect.left + 24, y: rect.bottom });
              }
            }
          : undefined
      }
      onContextMenu={
        isFriend
          ? (event) => {
              event.preventDefault();
              onMenu(friend, { x: event.clientX, y: event.clientY });
            }
          : undefined
      }
    >
      <NameplateBanner url={friend.nameplate_url} className="friend-row__plate">
        <span className="friend-row__avatar">
          <Avatar user={friend} size={32} />
          <span className="status-dot friend-row__dot" style={{ background: status.color }} title={status.label} />
        </span>
        <span className="friend-row__text">
          <span className="friend-row__name"><UserName user={friend} /></span>
          <span className="friend-row__status"> ({status.label})</span>
          {friend.status_text && <span className="friend-row__message"> – {friend.status_text}</span>}
        </span>
        {kind === 'incoming' && (
          <span className="friend-row__actions">
            <button type="button" className="friend-row__accept" onClick={() => onAccept(friend)}>Accept</button>
            <button type="button" className="friend-row__decline" onClick={() => onDecline(friend)} aria-label={`Decline ${friend.name}`} title="Decline">
              <CloseIcon size={14} />
            </button>
          </span>
        )}
        {kind === 'outgoing' && (
          <span className="friend-row__actions">
            <button type="button" className="friend-row__decline" onClick={() => onCancel(friend)} aria-label={`Cancel the request to ${friend.name}`} title="Cancel request">
              <CloseIcon size={14} />
            </button>
          </span>
        )}
      </NameplateBanner>
    </li>
  );
}
