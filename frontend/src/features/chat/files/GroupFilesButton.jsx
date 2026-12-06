import { useState } from 'react';
import { FolderIcon } from '../../../components/icons';
import GroupFilesModal from './GroupFilesModal';

// Chat header button (next to the call button) that opens the Files window
export default function GroupFilesButton({ groupId, groupName }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="square-button chat-header__files"
        onClick={() => setOpen(true)}
        aria-label="Files"
        aria-haspopup="dialog"
        title="Files"
      >
        <FolderIcon />
      </button>
      {open && <GroupFilesModal groupId={groupId} groupName={groupName} onClose={() => setOpen(false)} />}
    </>
  );
}
