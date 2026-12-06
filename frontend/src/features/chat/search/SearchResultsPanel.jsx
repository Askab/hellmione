import { useEffect, useRef } from 'react';
import { CloseIcon } from '../../../components/icons';
import SearchResult from './SearchResult';
import './MessageSearch.css';

// Search results in place of the member list (like Discord): count, order, the hits with
// "Jump", more while scrolling. `search` is useMessageSearch().
export default function SearchResultsPanel({ search, onJump }) {
  const sentinelRef = useRef(null);
  const listRef = useRef(null);
  const { loadMore, hasMore } = search;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !globalThis.IntersectionObserver || !hasMore) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    }, { root: listRef.current, rootMargin: '200px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, hasMore]);

  const heading =
    search.status === 'ready' ? `${search.total} ${search.total === 1 ? 'Result' : 'Results'}` : search.status === 'loading' ? 'Searching…' : 'Search';

  return (
    <aside className="search-panel" aria-label="Search results">
      <header className="search-panel__header">
        <h2 className="search-panel__title" aria-live="polite">{heading}</h2>
        <label className="search-panel__sort">
          <span className="sr-only">Order</span>
          <select value={search.sort} onChange={(event) => search.setSort(event.target.value)} disabled={search.status === 'invalid'}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
        <button type="button" className="icon-button" onClick={search.close} aria-label="Close search" title="Close search">
          <CloseIcon size={18} />
        </button>
      </header>

      <div className="search-panel__body" ref={listRef}>
        {search.status === 'invalid' && (
          <ul className="search-panel__problems" role="alert">
            {search.problems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
        )}
        {search.status === 'error' && <p className="search-panel__hint" role="alert">The search failed. Please try again.</p>}
        {search.status === 'ready' && search.results.length === 0 && (
          <p className="search-panel__hint">No messages match. Try other words or fewer filters.</p>
        )}

        {search.results.length > 0 && (
          <ol className="search-panel__results" aria-busy={search.status === 'loading'}>
            {search.results.map((message) => (
              <SearchResult key={message.id} message={message} words={search.words} onJump={onJump} />
            ))}
          </ol>
        )}

        {search.hasMore && (
          <div ref={sentinelRef} className="search-panel__more">
            {!globalThis.IntersectionObserver && (
              <button type="button" className="link-button" onClick={loadMore}>Load more</button>
            )}
            {search.loadingMore && <span role="status">Loading…</span>}
          </div>
        )}
      </div>
    </aside>
  );
}
