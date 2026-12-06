import { useState } from 'react';
import { GearIcon } from '../../components/icons';
import GroupSettingsModal from './GroupSettingsModal';

// ⚙ in the chat header: settings of the open conversation
export default function GroupSettingsButton({ group, userId, onLeft }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="square-button chat-header__settings"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={group.type === 'group' ? 'Group settings' : 'Chat settings'}
        title={group.type === 'group' ? 'Group settings' : 'Chat settings'}
      >
        <GearIcon />
      </button>
      {open && (
        <GroupSettingsModal
          group={group}
          userId={userId}
          onClose={() => setOpen(false)}
          onLeft={() => {
            setOpen(false);
            onLeft();
          }}
        />
      )}
    </>
  );
}
