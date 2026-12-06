import { useId, useRef, useState } from 'react';
import { CloseIcon, SearchIcon } from '../../../components/icons';
import { searchSuggestions } from './searchQuery';
import './MessageSearch.css';

// Search field of the chat header (like Discord): suggests filters (from:, has:, before:…),
// members after "from:" and values after "has:". Enter searches, Escape closes the suggestions,
// then clears the search.
export default function MessageSearchBox({ members, value, onChange, onSearch, onClear }) {
  const id = useId();
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const suggestions = focused ? searchSuggestions(value, members) : [];
  const open = suggestions.length > 0;

  const choose = (suggestion) => {
    onChange(suggestion.text);
    setActive(0);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' && open) {
      event.preventDefault();
      setActive((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp' && open) {
      event.preventDefault();
      setActive((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Tab' && open && value) {
      event.preventDefault();
      choose(suggestions[active] ?? suggestions[0]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      // A half-typed filter ("fr", "from:Le") is completed first
      const typing = /\S$/.test(value) && open;
      if (typing && value) choose(suggestions[active] ?? suggestions[0]);
      else if (value.trim()) {
        setFocused(false);
        onSearch(value);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (open) setFocused(false);
      else onClear();
    }
  };

  return (
    <div className="message-search">
      <SearchIcon size={16} className="message-search__icon" />
      <input
        ref={inputRef}
        type="text"
        className="message-search__input"
        placeholder="Search"
        value={value}
        maxLength={200}
        role="combobox"
        aria-label="Search messages"
        aria-expanded={open}
        aria-controls={`${id}-suggestions`}
        aria-activedescendant={open ? `${id}-suggestion-${active}` : undefined}
        aria-autocomplete="list"
        onChange={(event) => {
          onChange(event.target.value);
          setActive(0);
          setFocused(true);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
      />
      {value && (
        <button type="button" className="message-search__clear" onClick={onClear} aria-label="Clear search">
          <CloseIcon size={14} />
        </button>
      )}
      {open && (
        <ul className="message-search__suggestions" role="listbox" id={`${id}-suggestions`} aria-label="Search options">
          {!value && <li className="message-search__heading" role="presentation">Search options</li>}
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.text}
              id={`${id}-suggestion-${index}`}
              role="option"
              aria-selected={index === active}
              className={`message-search__option${index === active ? ' is-active' : ''}`}
              // Keep the focus in the field
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(suggestion)}
            >
              <strong>{suggestion.label}</strong>
              {suggestion.hint && <span className="message-search__hint">{suggestion.hint}</span>}
              <span className="message-search__description">{suggestion.description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
