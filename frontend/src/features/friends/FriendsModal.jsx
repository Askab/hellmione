import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import { CloseIcon, SearchIcon, UserPlusIcon } from '../../components/icons';
import { statusOf } from '../chat/statuses';
import { useProfile } from '../profile/useProfile';
import AddFriendForm from './AddFriendForm';
import FriendRow from './FriendRow';
import FriendSection from './FriendSection';
import PersonalMessage from './PersonalMessage';
import StatusPicker from './StatusPicker';
import { useFriends } from './useFriends';
import './FriendsModal.css';

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

// The "Friends" window, like the 2009 MSN Messenger in Hellmione's style: my card (nameplate,
// status, personal message), contact search, adding by email, and the contacts grouped into
// Friend requests / Available / Offline / Sent requests.
export default function FriendsModal({ onClose }) {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const friends = useFriends();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(null); // { friend, x, y }
  const [error, setError] = useState('');
  const [previousFocus] = useState(() => document.activeElement);
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, [previousFocus]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const run = async (action, message) => {
    setError('');
    try {
      await action();
    } catch {
      setError(message);
    }
  };

  const open = async (friend) => {
    setError('');
    try {
      const groupId = await friends.openConversation(friend.id);
      onClose();
      navigate(`/groups/${groupId}`);
    } catch {
      setError(`Could not open the conversation with ${friend.name}.`);
    }
  };

  const remove = (friend) => {
    setMenu(null);
    if (!window.confirm(`Remove ${friend.name} from your friends?`)) return;
    run(() => friends.remove(friend.id), 'Could not remove the friend.');
  };

  const search = query.trim().toLowerCase();
  const matches = (friend) => !search || friend.name.toLowerCase().includes(search) || friend.status_text?.toLowerCase().includes(search);
  const visible = friends.friends.filter(matches).sort(byName);
  const online = visible.filter((friend) => statusOf(friend.status_id).online);
  const offline = visible.filter((friend) => !statusOf(friend.status_id).online);
  const myStatus = profile?.preferred_status_id || profile?.status_id || 1;
  const rowProps = { onOpen: open, onMenu: (friend, position) => setMenu({ friend, ...position }) };

  return createPortal(
    <div
      className="friends-modal__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="friends-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="friends-modal-title"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            if (menu) setMenu(null);
            else onClose();
          }
        }}
      >
        <header className="friends-modal__titlebar">
          <h2 id="friends-modal-title">Friends</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" title="Close (Esc)">
            <CloseIcon size={18} />
          </button>
        </header>

        {profile && (
          <NameplateBanner url={profile.nameplate_url} className="friends-me">
            <Avatar user={profile} size={64} />
            <span className="friends-me__text">
              <span className="friends-me__line">
                <UserName user={profile} className="friends-me__name" />
                <StatusPicker value={myStatus} onChange={(statusId) => run(() => friends.setMyStatus({ status_id: statusId }), 'Could not change your status.')} />
              </span>
              <PersonalMessage value={profile.status_text ?? ''} onSave={(text) => friends.setMyStatus({ status_text: text })} />
            </span>
          </NameplateBanner>
        )}

        <div className="friends-modal__toolbar">
          <label className="friends-modal__search">
            <SearchIcon size={16} />
            <span className="sr-only">Search contacts</span>
            <input type="search" placeholder="Search contacts…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <button
            type="button"
            className={`square-button friends-modal__add${adding ? ' is-open' : ''}`}
            onClick={() => setAdding((value) => !value)}
            aria-expanded={adding}
            aria-label="Add a contact"
            title="Add a contact"
          >
            <UserPlusIcon />
          </button>
        </div>

        {adding && <AddFriendForm onSend={friends.request} onDone={() => setAdding(false)} />}
        {error && <p className="friends-modal__error" role="alert">{error}</p>}

        <div className="friends-modal__list">
          {friends.status === 'loading' && <p className="friends-modal__hint" role="status">Loading your friends…</p>}
          {friends.status === 'error' && <p className="friends-modal__hint" role="alert">Your friends could not be loaded.</p>}

          {friends.incoming.length > 0 && (
            <FriendSection id="friends-incoming" title="Friend requests" count={friends.incoming.length}>
              {friends.incoming.map((friend) => (
                <FriendRow
                  key={friend.id}
                  friend={friend}
                  kind="incoming"
                  onAccept={(user) => run(() => friends.accept(user.id), 'Could not accept the request.')}
                  onDecline={(user) => run(() => friends.decline(user.id), 'Could not decline the request.')}
                />
              ))}
            </FriendSection>
          )}

          {friends.status === 'ready' && (
            <>
              <FriendSection id="friends-online" title="Available" count={online.length}>
                {online.map((friend) => <FriendRow key={friend.id} friend={friend} {...rowProps} />)}
              </FriendSection>
              <FriendSection id="friends-offline" title="Offline" count={offline.length}>
                {offline.map((friend) => <FriendRow key={friend.id} friend={friend} {...rowProps} />)}
              </FriendSection>
            </>
          )}

          {friends.outgoing.length > 0 && (
            <FriendSection id="friends-outgoing" title="Sent requests" count={friends.outgoing.length} initiallyOpen={false}>
              {friends.outgoing.map((friend) => (
                <FriendRow
                  key={friend.id}
                  friend={friend}
                  kind="outgoing"
                  onCancel={(user) => run(() => friends.cancel(user.id), 'Could not cancel the request.')}
                />
              ))}
            </FriendSection>
          )}

          {friends.status === 'ready' && friends.friends.length === 0 && (
            <p className="friends-modal__hint">No friends yet. Add someone with the <strong>+</strong> button and their email address.</p>
          )}
          {friends.status === 'ready' && friends.friends.length > 0 && visible.length === 0 && (
            <p className="friends-modal__hint">No contact matches “{query}”.</p>
          )}
        </div>

        <p className="friends-modal__tip">Double-click a friend to chat. Right-click for more.</p>

        {menu && (
          <ul
            className="friends-menu"
            role="menu"
            aria-label={`Actions for ${menu.friend.name}`}
            style={{ left: menu.x, top: menu.y }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <li role="none">
              <button type="button" role="menuitem" autoFocus onClick={() => { const friend = menu.friend; setMenu(null); open(friend); }}>
                Send message
              </button>
            </li>
            <li role="none">
              <button type="button" role="menuitem" className="is-danger" onClick={() => remove(menu.friend)}>
                Remove friend
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}
