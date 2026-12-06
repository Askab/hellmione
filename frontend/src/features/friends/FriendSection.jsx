import { useState } from 'react';
import { ChevronDownIcon } from '../../components/icons';

// A collapsible group of the contact list: "▾ Available (13)"
export default function FriendSection({ id, title, count, children, initiallyOpen = true }) {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <section className="friend-section" aria-labelledby={`${id}-title`}>
      <h3 className="friend-section__title" id={`${id}-title`}>
        <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls={`${id}-list`}>
          <ChevronDownIcon size={14} className={open ? '' : 'is-collapsed'} />
          {title} <span className="friend-section__count">({count})</span>
        </button>
      </h3>
      {open && (
        <ul className="friend-section__list" id={`${id}-list`}>
          {children}
        </ul>
      )}
    </section>
  );
}
