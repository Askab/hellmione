import { useRef } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { MaximizeIcon, ScreenShareOffIcon } from '../../components/icons';
import VideoView from './VideoView';

// A screen share ("LIVE"), like Discord: others click "Watch Stream" to receive it
// (only viewers cost the sharer upload). The sharer sees a preview of their own screen.
export default function StreamTile({ member, state, volume, onVolume, onWatch, onStopWatching, onStopSharing, focused, onFocus }) {
  const ref = useRef(null);
  const name = member.name;
  const video = state.screenStream;
  const hasAudio = Boolean(video?.getAudioTracks?.().length);

  const fullscreen = () => ref.current?.requestFullscreen?.().catch(() => {});

  return (
    <li ref={ref} className={`stream-tile${focused ? ' is-focused' : ''}`} aria-label={`Screen of ${name}`}>
      <div className="stream-tile__header">
        <span className="stream-tile__live">Live</span>
        <span className="stream-tile__name">
          <UserName user={member} />
        </span>
      </div>

      {video ? (
        <VideoView
          stream={video}
          className="stream-tile__video"
          label={state.self ? 'Preview of your screen' : `Screen of ${name}`}
          onClick={onFocus}
        />
      ) : (
        <div className="stream-tile__placeholder">
          <Avatar user={member} size={56} />
          {state.watching ? (
            <span className="stream-tile__hint">Connecting to the stream…</span>
          ) : (
            <button type="button" className="call-panel__join" onClick={onWatch}>
              Watch Stream
            </button>
          )}
        </div>
      )}

      <div className="stream-tile__actions">
        {state.self ? (
          <button type="button" className="stream-tile__button is-danger" onClick={onStopSharing}>
            <ScreenShareOffIcon size={16} /> Stop sharing
          </button>
        ) : (
          state.watching && (
            <>
              {hasAudio && (
                <label className="stream-tile__volume">
                  <span className="sr-only">Stream volume of {name}</span>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={5}
                    value={Math.round(volume * 100)}
                    onChange={(event) => onVolume(Number(event.target.value) / 100)}
                  />
                </label>
              )}
              <button type="button" className="stream-tile__button" onClick={onStopWatching}>
                Stop watching
              </button>
            </>
          )
        )}
        {video && (
          <button type="button" className="stream-tile__icon" onClick={fullscreen} aria-label="Full screen" title="Full screen">
            <MaximizeIcon size={18} />
          </button>
        )}
      </div>
    </li>
  );
}
