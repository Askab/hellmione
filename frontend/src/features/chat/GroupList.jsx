import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import * as chatApi from '../../api/chat';
import * as groupsApi from '../../api/groups';
import Avatar from '../../components/Avatar';
import { BellOffIcon, UsersIcon, VolumeIcon } from '../../components/icons';
import GroupContextMenu from '../groups/GroupContextMenu';
import { useCall } from '../call/useCall';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';
import { formatRelativeShort } from '../../utils/time';
import { useGroups } from './useGroups';
import '../../components/NameplateBanner.css';
import './GroupList.css';

// `filter`: 'all' | 'groups' | 'chats'. Right click (or the Menu key) on a row opens its menu.
export default function GroupList({ filter = 'all' }) {
  const { groups, status, reload, markReadLocally } = useGroups();
  const { activeCalls, liveCalls } = useCall();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(null); // { group, position }
  const [error, setError] = useState('');

  if (status === 'loading') return <p className="empty-hint" role="status">Loading conversations…</p>;
  if (status === 'error') return <p className="empty-hint" role="alert">Could not load your conversations.</p>;
  if (groups.length === 0) return <p className="empty-hint">No conversations yet.</p>;

  const shown = groups.filter((group) => filter === 'all' || (filter === 'groups' ? group.type === 'group' : group.type !== 'group'));
  const run = (action, message) => {
    setError('');
    action()
      .then(() => reload?.())
      .catch(() => setError(message));
  };
  const openMenu = (group, position) => setMenu({ group, position });

  return (
    <>
    {error && <p className="empty-hint" role="alert">{error}</p>}
    {shown.length === 0 && <p className="empty-hint">{filter === 'groups' ? 'No groups yet.' : 'No private chats yet.'}</p>}
    <ul className="group-list">
      {shown.map((group) => (
        <li
          key={group.id}
          className={group.muted ? 'is-muted' : undefined}
          onContextMenu={(event) => {
            event.preventDefault();
            openMenu(group, { x: event.clientX, y: event.clientY });
          }}
          onKeyDown={(event) => {
            if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
              event.preventDefault();
              const rect = event.currentTarget.getBoundingClientRect();
              openMenu(group, { x: rect.left + 40, y: rect.bottom });
            }
          }}
        >
          <NavLink
            to={`/groups/${group.id}`}
            className={`group-list__item${group.nameplate_url ? ' nameplate nameplate--has-image' : ''}`}
            style={group.nameplate_url ? { '--nameplate-image': `url("${encodeURI(group.nameplate_url)}")` } : undefined}
          >
            <Avatar user={{ name: group.name, avatar_url: group.avatar_url }} size={48} />
            <span className="group-list__text">
              <span
                className="group-list__name"
                dangerouslySetInnerHTML={{ __html: sanitizeInlineHtml(group.name_html) }}
              />
              <span className="group-list__preview">
                {group.type === 'group' && (
                  <span className="group-list__members">
                    <UsersIcon size={14} /> {group.member_count} |
                  </span>
                )}
                {group.last_message
                  ? `${group.type === 'group' && group.last_message.author_name ? `${group.last_message.author_name}: ` : ''}${group.last_message.text}`
                  : 'No messages yet'}
              </span>
            </span>
            <span className="group-list__meta">
              {group.muted && <BellOffIcon size={14} className="group-list__muted" aria-hidden={false} role="img" aria-label="Muted" />}
              {(activeCalls[group.id]?.length ?? 0) > 0 ? (
                <span className="group-list__call" title="Call in progress">
                  <VolumeIcon size={14} aria-hidden="true" /> {activeCalls[group.id].length}
                  <span className="sr-only"> in call</span>
                  {liveCalls?.[group.id] && <span className="live-badge" title="Someone is sharing their screen">Live</span>}
                </span>
              ) : (
                <span className="group-list__time">{formatRelativeShort(group.last_message?.created_at)}</span>
              )}
              {group.unread_count > 0 && (
                <span
                  className={`group-list__badge${group.unread_mentions_count > 0 ? ' is-mention' : ''}`}
                  aria-label={`${group.unread_count} unread`}
                >
                  {group.unread_mentions_count > 0 ? '@' : group.unread_count}
                </span>
              )}
            </span>
          </NavLink>
        </li>
      ))}
    </ul>
    {menu && (
      <GroupContextMenu
        group={menu.group}
        position={menu.position}
        onClose={() => setMenu(null)}
        onMarkRead={() =>
          run(() => chatApi.markGroupRead(menu.group.id).then(() => markReadLocally?.(menu.group.id)), 'Could not mark it as read.')
        }
        onPin={(pinned) => run(() => groupsApi.pinGroup(menu.group.id, pinned), 'Could not pin the conversation.')}
        onMute={(minutes) => run(() => groupsApi.muteGroup(menu.group.id, minutes), 'Could not change the notifications.')}
        onLeave={() => {
          const group = menu.group;
          if (!window.confirm(`Leave ${group.name}?`)) return;
          run(async () => {
            await groupsApi.leaveGroup(group.id);
            if (location.pathname.startsWith(`/groups/${group.id}`)) navigate('/');
          }, 'Could not leave the group.');
        }}
      />
    )}
    </>
  );
}
