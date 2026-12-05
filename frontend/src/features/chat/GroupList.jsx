import { NavLink } from 'react-router';
import Avatar from '../../components/Avatar';
import { UsersIcon, VolumeIcon } from '../../components/icons';
import { useCall } from '../call/useCall';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';
import { formatRelativeShort } from '../../utils/time';
import { useGroups } from './useGroups';
import '../../components/NameplateBanner.css';
import './GroupList.css';

export default function GroupList() {
  const { groups, status } = useGroups();
  const { activeCalls, liveCalls } = useCall();

  if (status === 'loading') return <p className="empty-hint" role="status">Loading conversations…</p>;
  if (status === 'error') return <p className="empty-hint" role="alert">Could not load your conversations.</p>;
  if (groups.length === 0) return <p className="empty-hint">No conversations yet.</p>;

  return (
    <ul className="group-list">
      {groups.map((group) => (
        <li key={group.id}>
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
  );
}
