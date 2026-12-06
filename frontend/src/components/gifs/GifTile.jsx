import { StarIcon } from '../icons';
import GifMedia from './GifMedia';

// One GIF of the picker: click sends it, the star adds/removes it from the favourites
export default function GifTile({ gif, index, favorite, onSelect, onToggleFavorite }) {
  const label = gif.title || 'GIF';
  return (
    <div className="gif-tile">
      <button type="button" className="gif-tile__send" data-gif-index={index} onClick={() => onSelect(gif)} aria-label={`Send ${label}`} title={label}>
        <GifMedia src={gif.preview_url} poster={gif.poster_url} title={label} width={gif.width} height={gif.height} />
      </button>
      <button
        type="button"
        className={`gif-tile__star${favorite ? ' is-favorite' : ''}`}
        onClick={() => onToggleFavorite(gif)}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
        title={favorite ? 'Remove from Favourites' : 'Add to Favourites'}
        tabIndex={-1}
      >
        <StarIcon size={18} filled={favorite} />
      </button>
    </div>
  );
}
