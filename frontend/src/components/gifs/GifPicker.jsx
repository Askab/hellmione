import { useEffect, useRef, useState } from 'react';
import { fetchGifCategories, fetchTrendingGifs } from '../../api/gifs';
import { ArrowLeftIcon, SearchIcon, StarIcon, TrendingIcon } from '../icons';
import GifMedia from './GifMedia';
import GifTile from './GifTile';
import { useGifFavorites } from './gifFavorites';
import { masonryColumns } from './masonry';
import { useGifResults } from './useGifResults';
import './GifPicker.css';

const SEARCH_DELAY_MS = 300;

// The GIFs tab of the expression picker (like Discord): start page with Favourites, Trending and
// category tiles; search; a two-column masonry of results that loads more while scrolling.
// Clicking a GIF calls `onSelect(gif)`.
export default function GifPicker({ onSelect }) {
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [view, setView] = useState('home'); // 'home' | 'favorites' | 'trending'
  const [categories, setCategories] = useState([]);
  const [trendingCover, setTrendingCover] = useState(null);
  const [favoriteError, setFavoriteError] = useState('');
  const favorites = useGifFavorites();
  const searchRef = useRef(null);
  const scrollRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    searchRef.current?.focus();
    let cancelled = false;
    fetchGifCategories()
      .then((response) => !cancelled && setCategories(response.categories ?? []))
      .catch(() => {});
    fetchTrendingGifs()
      .then((response) => !cancelled && setTrendingCover(response.items?.[0] ?? null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), query.trim() ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = term !== '';
  const source = searching ? { type: 'search', q: term } : view === 'trending' ? { type: 'trending' } : null;
  const results = useGifResults(source);
  const showingFavorites = !searching && view === 'favorites';
  const items = showingFavorites ? favorites.items : results.items;
  const status = showingFavorites ? (favorites.status === 'loading' ? 'loading' : 'ready') : results.status;
  const onHome = !searching && view === 'home';

  // Load the next page when the end of the list scrolls into view
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !globalThis.IntersectionObserver || !results.hasMore) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) results.loadMore();
    }, { root: scrollRef.current, rootMargin: '200px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [results]);

  useEffect(() => {
    scrollRef.current?.scrollTo?.(0, 0);
  }, [term, view]);

  const goHome = () => {
    setQuery('');
    setTerm('');
    setView('home');
    searchRef.current?.focus();
  };

  const toggleFavorite = (gif) => {
    setFavoriteError('');
    favorites.toggle(gif).catch(() => setFavoriteError('Could not update your favourites.'));
  };

  // Arrow keys move between GIFs in reading order
  const handleGridKeys = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 2, ArrowLeft: -1, ArrowUp: -2 }[event.key];
    const index = Number(event.target.dataset?.gifIndex);
    if (!step || Number.isNaN(index)) return;
    const next = scrollRef.current?.querySelector(`[data-gif-index="${index + step}"]`);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  const title = searching ? term : view === 'favorites' ? 'Favourites' : view === 'trending' ? 'Trending GIFs' : '';

  return (
    <div className="gif-picker">
      <div className="gif-picker__header">
        {!onHome && (
          <button type="button" className="gif-picker__back" onClick={goHome} aria-label="Back to GIF categories">
            <ArrowLeftIcon size={18} />
          </button>
        )}
        <label className="gif-picker__search">
          <SearchIcon size={18} />
          <span className="sr-only">Search GIFs</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Search Klipy"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      <div className="gif-picker__body" ref={scrollRef}>
        {onHome ? (
          <ul className="gif-picker__categories" aria-label="GIF categories">
            <li>
              <button type="button" className="gif-category gif-category--favorites" onClick={() => setView('favorites')}>
                {favorites.items[0] && (
                  <GifMedia src={favorites.items[0].preview_url} poster={favorites.items[0].poster_url} className="gif-category__media" />
                )}
                <span className="gif-category__label"><StarIcon size={18} filled /> Favourites</span>
              </button>
            </li>
            <li>
              <button type="button" className="gif-category" onClick={() => setView('trending')}>
                {trendingCover && <GifMedia src={trendingCover.preview_url} poster={trendingCover.poster_url} className="gif-category__media" />}
                <span className="gif-category__label"><TrendingIcon size={18} /> Trending GIFs</span>
              </button>
            </li>
            {categories.map((category) => (
              <li key={category.term}>
                <button type="button" className="gif-category" onClick={() => setQuery(category.term)}>
                  {category.preview_url && <GifMedia src={category.preview_url} poster={category.poster_url} className="gif-category__media" />}
                  <span className="gif-category__label">{category.term}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <h3 className="gif-picker__title">{title}</h3>
            {favoriteError && <p className="gif-picker__hint" role="alert">{favoriteError}</p>}
            {status === 'loading' && items.length === 0 && <p className="gif-picker__hint" role="status">Loading GIFs…</p>}
            {status === 'error' && <p className="gif-picker__hint" role="alert">GIFs could not be loaded.</p>}
            {status === 'ready' && items.length === 0 && (
              <p className="gif-picker__hint">
                {showingFavorites ? 'No favourites yet. Click the star on a GIF to add it.' : `No GIFs found for “${term}”.`}
              </p>
            )}
            {items.length > 0 && (
              <div className="gif-picker__grid" role="list" aria-label={title} onKeyDown={handleGridKeys}>
                {masonryColumns(items).map((column, columnIndex) => (
                  <div key={columnIndex} className="gif-picker__column">
                    {column.map(({ gif, index }) => (
                      <div key={gif.id} role="listitem">
                        <GifTile
                          gif={gif}
                          index={index}
                          favorite={favorites.ids.has(gif.id)}
                          onSelect={onSelect}
                          onToggleFavorite={toggleFavorite}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {!showingFavorites && results.hasMore && (
              <div ref={sentinelRef} className="gif-picker__more">
                {!globalThis.IntersectionObserver && (
                  <button type="button" className="link-button" onClick={results.loadMore}>Load more</button>
                )}
                {results.loadingMore && <span role="status">Loading…</span>}
              </div>
            )}
          </>
        )}
      </div>

      {/* Required by Klipy's terms */}
      <p className="gif-picker__attribution">Powered by KLIPY</p>
    </div>
  );
}
