import { useState } from 'react';
import * as groupsApi from '../../api/groups';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { useFriends } from '../friends/useFriends';
import FriendPicker from './FriendPicker';
import GroupDialog from './GroupDialog';
import GroupPictureField from './GroupPictureField';
import { GROUP_NAME_MAX, isGroup, isOwner, MUTE_OPTIONS, mutedLabel } from './groupOptions';

const SECTIONS = [
  { id: 'overview', label: 'Overview', groupsOnly: true },
  { id: 'members', label: 'Members', groupsOnly: true },
  { id: 'notifications', label: 'Notifications' },
  { id: 'privacy', label: 'Privacy' },
];

const errorText = (error, fallback) => {
  const errors = error?.data?.errors ?? {};
  return Object.values(errors)[0]?.[0] ?? error?.data?.message ?? fallback;
};

// Settings of the open conversation, with a sidebar like the settings window.
// Groups: Overview (owner edits), Members (anyone invites friends, the owner removes),
// Notifications (mute, pin), Privacy (clear my history, leave). Private chats: the last two.
export default function GroupSettingsModal({ group, userId, onClose, onLeft }) {
  const sections = SECTIONS.filter((section) => isGroup(group) || !section.groupsOnly);
  const [section, setSection] = useState(sections[0].id);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action, fallback, success = '') => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      if (success) setNotice(success);
      return true;
    } catch (requestError) {
      setError(errorText(requestError, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const props = { group, userId, run, busy };

  return (
    <GroupDialog title={`${isGroup(group) ? 'Group' : 'Chat'} settings — ${group.name}`} onClose={onClose} wide>
      <div className="group-settings">
        <nav className="group-settings__nav" aria-label="Settings sections">
          {sections.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`group-settings__link${section === item.id ? ' active' : ''}`}
              aria-current={section === item.id ? 'page' : undefined}
              onClick={() => {
                setSection(item.id);
                setError('');
                setNotice('');
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <section className="group-settings__content" aria-label={sections.find((item) => item.id === section).label}>
          {error && <p className="group-dialog__error" role="alert">{error}</p>}
          {notice && <p className="group-dialog__notice" role="status">{notice}</p>}
          {section === 'overview' && <Overview {...props} />}
          {section === 'members' && <Members {...props} />}
          {section === 'notifications' && <Notifications {...props} />}
          {section === 'privacy' && <Privacy {...props} onLeft={onLeft} />}
        </section>
      </div>
    </GroupDialog>
  );
}

function Overview({ group, userId, run, busy }) {
  const owner = isOwner(group, userId);
  const [name, setName] = useState(group.name);
  const [title, setTitle] = useState(group.title ?? '');
  const ownerName = group.members?.find((member) => member.id === group.owner_id)?.name;

  if (!owner) {
    return (
      <div className="group-overview">
        <Avatar user={{ name: group.name, avatar_url: group.avatar_url }} size={72} />
        <p><strong>{group.name}</strong>{group.title ? ` — ${group.title}` : ''}</p>
        <p className="group-settings__hint">Only the boss{ownerName ? ` (${ownerName})` : ''} can change the name, subtitle and picture.</p>
      </div>
    );
  }

  return (
    <form
      className="group-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) run(() => groupsApi.updateGroup(group.id, { name: name.trim(), title: title.trim() || null }), 'Could not save the group.', 'Saved.');
      }}
    >
      <GroupPictureField
        name={group.name}
        url={group.avatar_url}
        disabled={busy}
        onChoose={(file) => run(() => groupsApi.uploadGroupPicture(group.id, file), 'Could not upload the picture.', 'Picture updated.')}
        onRemove={() => run(() => groupsApi.removeGroupPicture(group.id), 'Could not remove the picture.', 'Picture removed.')}
      />
      <label className="group-form__field">
        <span>Group name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={GROUP_NAME_MAX} required />
      </label>
      <label className="group-form__field">
        <span>Subtitle <small>(optional)</small></span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={GROUP_NAME_MAX} />
      </label>
      <div className="group-form__actions">
        <button type="submit" className="pill-button" disabled={busy || !name.trim()}>Save changes</button>
      </div>
    </form>
  );
}

function Members({ group, userId, run, busy }) {
  const { friends } = useFriends();
  const [selected, setSelected] = useState(() => new Set());
  const owner = isOwner(group, userId);
  const memberIds = new Set(group.members.map((member) => member.id));
  const invitable = friends.filter((friend) => !memberIds.has(friend.id));

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="group-members">
      <h3>Members ({group.members.length})</h3>
      <ul className="group-members__list">
        {group.members.map((member) => (
          <li key={member.id} className="group-members__row">
            <Avatar user={member} size={32} />
            <span className="group-members__name"><UserName user={member} /></span>
            {member.id === group.owner_id && <span className="group-members__badge">Boss</span>}
            {owner && member.id !== userId && (
              <button
                type="button"
                className="group-members__remove"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Remove ${member.name} from the group?`)) {
                    run(() => groupsApi.removeGroupMember(group.id, member.id), 'Could not remove the member.', `${member.name} was removed.`);
                  }
                }}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      <h3>Invite friends</h3>
      <FriendPicker friends={invitable} selected={selected} onToggle={toggle} emptyText="All your friends are in this group already." />
      <div className="group-form__actions">
        <button
          type="button"
          className="pill-button"
          disabled={busy || selected.size === 0}
          onClick={async () => {
            if (await run(() => groupsApi.addGroupMembers(group.id, [...selected]), 'Could not add the friends.', 'Invited.')) setSelected(new Set());
          }}
        >
          Add to group
        </button>
      </div>
    </div>
  );
}

function Notifications({ group, run, busy }) {
  return (
    <div className="group-notifications">
      <fieldset>
        <legend>Mute this conversation</legend>
        <p className="group-settings__hint" aria-live="polite">
          {group.muted ? mutedLabel(group.muted_until) : 'You get notifications about new messages.'}
        </p>
        <div className="group-notifications__options">
          {group.muted && (
            <button type="button" className="pill-button" disabled={busy} onClick={() => run(() => groupsApi.muteGroup(group.id, 0), 'Could not unmute.', 'Unmuted.')}>
              Unmute
            </button>
          )}
          {MUTE_OPTIONS.map((option) => (
            <button
              key={option.label}
              type="button"
              className="group-notifications__option"
              disabled={busy}
              onClick={() => run(() => groupsApi.muteGroup(group.id, option.minutes), 'Could not mute.', `Muted ${option.label.toLowerCase()}.`)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="group-notifications__pin">
        <input
          type="checkbox"
          checked={Boolean(group.pinned)}
          disabled={busy}
          onChange={(event) => {
            const pinned = event.target.checked;
            run(() => groupsApi.pinGroup(group.id, pinned), 'Could not change it.', pinned ? 'Pinned to the top.' : 'Unpinned.');
          }}
        />
        Pin to the top of the conversation list
      </label>
    </div>
  );
}

function Privacy({ group, userId, run, busy, onLeft }) {
  const owner = isOwner(group, userId);

  return (
    <div className="group-privacy">
      <div className="group-privacy__item">
        <h3>Clear my history</h3>
        <p className="group-settings__hint">Hides the messages so far for you only. The others still see them.</p>
        <button
          type="button"
          className="pill-button is-danger"
          disabled={busy}
          onClick={() => {
            if (window.confirm('Clear the history of this conversation for you?')) {
              run(() => groupsApi.clearGroupHistory(group.id), 'Could not clear the history.', 'Your history was cleared.');
            }
          }}
        >
          Clear my history
        </button>
      </div>
      {isGroup(group) && (
        <div className="group-privacy__item">
          <h3>Leave group</h3>
          <p className="group-settings__hint">
            You won't see the group any more until someone invites you again.
            {owner && ' You are the boss: the member who joined the earliest becomes the new boss.'}
          </p>
          <button
            type="button"
            className="pill-button is-danger"
            disabled={busy}
            onClick={async () => {
              if (window.confirm(`Leave ${group.name}?`) && (await run(() => groupsApi.leaveGroup(group.id), 'Could not leave the group.'))) onLeft();
            }}
          >
            Leave group
          </button>
        </div>
      )}
    </div>
  );
}
