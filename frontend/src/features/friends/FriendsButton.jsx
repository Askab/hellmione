import { useState } from 'react';
import { UserPlusIcon } from '../../components/icons';
import FriendsModal from './FriendsModal';
import { useFriends } from './useFriends';

// Header button of the Friends window, with the number of friend requests waiting
export default function FriendsButton() {
  const [open, setOpen] = useState(false);
  const { incoming } = useFriends();
  const waiting = incoming.length;

  return (
    <>
      <button
        type="button"
        className="square-button friends-button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={waiting ? `Friends (${waiting} friend requests)` : 'Friends'}
        title="Friends"
      >
        <UserPlusIcon />
        {waiting > 0 && <span className="friends-button__badge" aria-hidden="true">{waiting > 9 ? '9+' : waiting}</span>}
      </button>
      {open && <FriendsModal onClose={() => setOpen(false)} />}
    </>
  );
}
