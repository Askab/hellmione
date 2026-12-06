import { useState } from 'react';
import { PlusIcon } from '../../components/icons';
import CreateGroupModal from './CreateGroupModal';

// "Create group" in the app header
export default function CreateGroupButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="pill-button app-header__create" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <PlusIcon /> Create group
      </button>
      {open && <CreateGroupModal onClose={() => setOpen(false)} />}
    </>
  );
}
