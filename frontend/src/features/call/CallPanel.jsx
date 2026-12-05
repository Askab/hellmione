import { useCallback, useState } from 'react';
import {
  HeadphonesIcon,
  HeadphonesOffIcon,
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  PhoneOffIcon,
  ScreenShareIcon,
  ScreenShareOffIcon,
  VideoIcon,
  VideoOffIcon,
} from '../../components/icons';
import { screenAudioId } from './callIds';
import ParticipantTile from './ParticipantTile';
import ScreenShareMenu from './ScreenShareMenu';
import StreamTile from './StreamTile';
import { useCall, useCallLevels } from './useCall';
import './CallPanel.css';

// The call of the open conversation: screen shares ("LIVE"), participants (camera or avatar,
// green ring while speaking), per-user volume and the call controls.
// Shown while a call is going on in the group. Click a video to make it big.
export default function CallPanel({ groupId, members }) {
  const { speaking } = useCallLevels();
  const {
    call,
    activeCalls,
    volumes,
    muted,
    deafened,
    canShareScreen,
    join,
    leave,
    toggleMute,
    toggleDeafen,
    toggleCamera,
    startScreenShare,
    stopScreenShare,
    watchStream,
    stopWatching,
    setVolume,
  } = useCall();
  const [volumeFor, setVolumeFor] = useState(null);
  const [focused, setFocused] = useState(null); // 'camera:{id}' | 'screen:{id}'
  const [shareMenu, setShareMenu] = useState(false);
  const closeShareMenu = useCallback(() => setShareMenu(false), []);

  const inThisCall = call.status !== 'idle' && call.groupId === groupId;
  const participantIds = inThisCall ? call.participants.map((p) => p.user_id) : (activeCalls[groupId] ?? []);

  if (!inThisCall && participantIds.length === 0) return null;

  const memberById = new Map(members.map((member) => [member.id, member]));
  const memberOf = (userId) => memberById.get(userId) ?? { id: userId, name: 'Unknown' };
  const stateOf = (userId) => (inThisCall ? call.participants.find((p) => p.user_id === userId) : null);
  const sharers = inThisCall ? call.participants.filter((p) => p.screen) : [];
  const toggleFocus = (key) => setFocused((current) => (current === key ? null : key));

  return (
    <section className={`call-panel${focused ? ' has-focus' : ''}`} aria-label="Voice call">
      {sharers.length > 0 && (
        <ul className="call-panel__streams" aria-label="Screen shares">
          {sharers.map((state) => (
            <StreamTile
              key={state.user_id}
              member={memberOf(state.user_id)}
              state={state}
              volume={volumes[screenAudioId(state.user_id)] ?? 1}
              onVolume={(volume) => setVolume(screenAudioId(state.user_id), volume)}
              onWatch={() => watchStream(state.user_id)}
              onStopWatching={() => {
                stopWatching(state.user_id);
                if (focused === `screen:${state.user_id}`) setFocused(null);
              }}
              onStopSharing={stopScreenShare}
              focused={focused === `screen:${state.user_id}`}
              onFocus={() => toggleFocus(`screen:${state.user_id}`)}
            />
          ))}
        </ul>
      )}

      <ul className="call-panel__tiles">
        {participantIds.map((userId) => {
          const state = stateOf(userId);
          return (
            <ParticipantTile
              key={userId}
              member={memberOf(userId)}
              state={state}
              inCall={inThisCall}
              speaking={speaking.has(userId)}
              volume={volumes[userId] ?? 1}
              volumeOpen={volumeFor === userId}
              onToggleVolume={() => setVolumeFor(volumeFor === userId ? null : userId)}
              onVolume={(volume) => setVolume(userId, volume)}
              focused={focused === `camera:${userId}`}
              onFocus={() => toggleFocus(`camera:${userId}`)}
            />
          );
        })}
      </ul>

      <div className="call-panel__controls">
        {inThisCall ? (
          <>
            <button
              type="button"
              className={`call-control${muted ? ' is-active' : ''}`}
              onClick={toggleMute}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute' : 'Mute'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <MicOffIcon /> : <MicIcon />}
            </button>
            <button
              type="button"
              className={`call-control${deafened ? ' is-active' : ''}`}
              onClick={toggleDeafen}
              aria-pressed={deafened}
              aria-label={deafened ? 'Undeafen' : 'Deafen'}
              title={deafened ? 'Undeafen' : 'Deafen'}
            >
              {deafened ? <HeadphonesOffIcon /> : <HeadphonesIcon />}
            </button>
            <button
              type="button"
              className={`call-control${call.camera ? ' is-on' : ''}`}
              onClick={toggleCamera}
              aria-pressed={Boolean(call.camera)}
              aria-label={call.camera ? 'Turn off camera' : 'Turn on camera'}
              title={call.camera ? 'Turn off camera' : 'Turn on camera'}
            >
              {call.camera ? <VideoIcon /> : <VideoOffIcon />}
            </button>
            {canShareScreen && (
              <span className="call-control__wrap">
                <button
                  type="button"
                  className={`call-control${call.screen ? ' is-on' : ''}`}
                  onClick={() => (call.screen ? stopScreenShare() : setShareMenu((open) => !open))}
                  aria-pressed={Boolean(call.screen)}
                  aria-haspopup={call.screen ? undefined : 'menu'}
                  aria-expanded={call.screen ? undefined : shareMenu}
                  aria-label={call.screen ? 'Stop sharing your screen' : 'Share your screen'}
                  title={call.screen ? 'Stop sharing your screen' : 'Share your screen'}
                >
                  {call.screen ? <ScreenShareOffIcon /> : <ScreenShareIcon />}
                </button>
                {shareMenu && !call.screen && (
                  <ScreenShareMenu
                    onPick={(quality) => {
                      setShareMenu(false);
                      startScreenShare(quality);
                    }}
                    onClose={closeShareMenu}
                  />
                )}
              </span>
            )}
            <button type="button" className="call-control call-control--leave" onClick={leave} aria-label="Leave call" title="Leave call">
              <PhoneOffIcon />
            </button>
          </>
        ) : (
          <button type="button" className="call-panel__join" onClick={() => join(groupId)} disabled={call.status === 'joining'}>
            <PhoneIcon size={20} /> Join call
          </button>
        )}
      </div>
    </section>
  );
}
