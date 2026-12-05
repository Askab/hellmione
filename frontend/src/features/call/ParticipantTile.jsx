import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { HeadphonesOffIcon, MicOffIcon, VideoIcon, VolumeIcon } from '../../components/icons';
import VideoView from './VideoView';

// One participant of the call: camera video or avatar, speaking ring, mute/deafen badges,
// and (for others) their volume (button or right click)
export default function ParticipantTile({ member, state, inCall, speaking, volume, volumeOpen, onToggleVolume, onVolume, focused, onFocus }) {
  const connecting = state && !state.self && state.connectionState !== 'connected';
  const video = state?.cameraStream ?? null;
  const name = member.name;

  return (
    <li
      className={`call-tile${speaking ? ' is-speaking' : ''}${connecting ? ' is-connecting' : ''}${video ? ' call-tile--video' : ''}${focused ? ' is-focused' : ''}`}
      onContextMenu={(event) => {
        if (!inCall || state?.self) return;
        event.preventDefault();
        onToggleVolume();
      }}
    >
      {video ? (
        <VideoView
          stream={video}
          mirrored={state.self}
          className="call-tile__video"
          label={state.self ? 'Your camera' : `Camera of ${name}`}
          onClick={onFocus}
        />
      ) : (
        <Avatar user={member} size={64} />
      )}
      <span className="call-tile__name">
        <UserName user={member} />
        {speaking && <span className="sr-only"> (speaking)</span>}
      </span>
      <span className="call-tile__badges">
        {state?.camera && !video && <VideoIcon size={16} aria-hidden={false} aria-label="Camera on" role="img" />}
        {state?.muted && <MicOffIcon size={16} aria-hidden={false} aria-label="Muted" role="img" />}
        {state?.deafened && <HeadphonesOffIcon size={16} aria-hidden={false} aria-label="Deafened" role="img" />}
        {connecting && <span className="call-tile__connecting">Connecting…</span>}
      </span>
      {inCall && !state?.self && (
        <button
          type="button"
          className="call-tile__volume-button"
          aria-label={`Volume of ${name}`}
          aria-expanded={volumeOpen}
          onClick={onToggleVolume}
        >
          <VolumeIcon size={16} />
        </button>
      )}
      {volumeOpen && (
        <label className="call-tile__volume">
          <span className="sr-only">Volume of {name}</span>
          <input
            type="range"
            min={0}
            max={200}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(event) => onVolume(Number(event.target.value) / 100)}
            autoFocus
            onKeyDown={(event) => {
              if (event.key === 'Escape') onToggleVolume();
            }}
          />
          <output>{Math.round(volume * 100)}%</output>
        </label>
      )}
    </li>
  );
}
