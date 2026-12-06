import { useState } from 'react';
import { useNavigate } from 'react-router';
import { createGroup, uploadGroupPicture } from '../../api/groups';
import { useGroups } from '../chat/useGroups';
import { useFriends } from '../friends/useFriends';
import FriendPicker from './FriendPicker';
import GroupDialog from './GroupDialog';
import GroupPictureField from './GroupPictureField';
import { GROUP_NAME_MAX, MAX_GROUP_MEMBERS } from './groupOptions';

// "Create group": name, subtitle, picture and the friends to invite; opens the new group
export default function CreateGroupModal({ onClose }) {
  const navigate = useNavigate();
  const { friends } = useFriends();
  const { reload } = useGroups();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [picture, setPicture] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const { id } = await createGroup({ name, title, userIds: [...selected] });
      // The group exists even if the picture fails; it can be set again in its settings
      if (picture) await uploadGroupPicture(id, picture).catch(() => {});
      reload?.();
      onClose();
      navigate(`/groups/${id}`);
    } catch (requestError) {
      const errors = requestError?.data?.errors ?? {};
      setError(errors.name?.[0] ?? errors.user_ids?.[0] ?? 'Could not create the group.');
      setSaving(false);
    }
  };

  return (
    <GroupDialog title="Create group" onClose={onClose}>
      <form className="group-form" onSubmit={submit} noValidate>
        <GroupPictureField name={name} file={picture} onChoose={setPicture} onRemove={() => setPicture(null)} disabled={saving} />
        <label className="group-form__field">
          <span>Group name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={GROUP_NAME_MAX} required autoFocus placeholder="e.g. Raccoon City" />
        </label>
        <label className="group-form__field">
          <span>Subtitle <small>(optional)</small></span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={GROUP_NAME_MAX} placeholder="Shown under the name" />
        </label>
        <fieldset className="group-form__members">
          <legend>Invite friends <small>(up to {MAX_GROUP_MEMBERS - 1})</small></legend>
          <FriendPicker friends={friends} selected={selected} onToggle={toggle} emptyText="Add friends first to invite them. You can still create the group." />
        </fieldset>
        {error && <p className="group-dialog__error" role="alert">{error}</p>}
        <div className="group-form__actions">
          <button type="button" className="link-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="pill-button" disabled={!name.trim() || saving}>
            {saving ? 'Creating…' : 'Create group'}
          </button>
        </div>
      </form>
    </GroupDialog>
  );
}
