import { useState } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { SearchIcon } from '../../components/icons';

// Searchable checklist of friends (inviting to a group)
export default function FriendPicker({ friends, selected, onToggle, emptyText = 'No friends to add.' }) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const shown = friends.filter((friend) => !search || friend.name.toLowerCase().includes(search));

  return (
    <div className="friend-picker">
      <label className="friend-picker__search">
        <SearchIcon size={16} />
        <span className="sr-only">Search friends</span>
        <input type="search" placeholder="Search friends…" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {friends.length === 0 ? (
        <p className="friend-picker__hint">{emptyText}</p>
      ) : (
        <ul className="friend-picker__list" aria-label="Friends">
          {shown.map((friend) => (
            <li key={friend.id}>
              <label className="friend-picker__row">
                <input type="checkbox" checked={selected.has(friend.id)} onChange={() => onToggle(friend.id)} />
                <Avatar user={friend} size={32} />
                <span className="friend-picker__name"><UserName user={friend} /></span>
              </label>
            </li>
          ))}
          {shown.length === 0 && <li className="friend-picker__hint">No friend matches “{query}”.</li>}
        </ul>
      )}
      {selected.size > 0 && <p className="friend-picker__count" aria-live="polite">{selected.size} selected</p>}
    </div>
  );
}
