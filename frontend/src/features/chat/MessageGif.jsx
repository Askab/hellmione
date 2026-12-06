import { useState } from 'react';
import GifMedia from '../../components/gifs/GifMedia';
import { useGifFavorites } from '../../components/gifs/gifFavorites';
import { StarIcon } from '../../components/icons';

const MAX_WIDTH = 360;
const MAX_HEIGHT = 300;

// A GIF sent from the picker: the looping video, scaled down to fit, with a favourite star
export default function MessageGif({ gif }) {
  const favorites = useGifFavorites();
  const [failed, setFailed] = useState(false);
  const favorite = favorites.ids.has(gif.id);
  const label = gif.title || 'GIF';

  const scale = Math.min(1, MAX_WIDTH / (gif.width || MAX_WIDTH), MAX_HEIGHT / (gif.height || MAX_HEIGHT));
  const size = { width: Math.round((gif.width || MAX_WIDTH) * scale), maxWidth: '100%' };

  return (
    <div className="message-gif" style={size}>
      <GifMedia src={gif.url} poster={gif.poster_url} title={label} width={gif.width} height={gif.height} />
      <button
        type="button"
        className={`message-gif__star${favorite ? ' is-favorite' : ''}`}
        onClick={() => {
          setFailed(false);
          favorites.toggle(gif).catch(() => setFailed(true));
        }}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
        title={failed ? 'Could not update your favourites' : favorite ? 'Remove from Favourites' : 'Add to Favourites'}
      >
        <StarIcon size={18} filled={favorite} />
      </button>
    </div>
  );
}
