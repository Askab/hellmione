import { useState } from 'react';
import Avatar from '../../components/Avatar';
import UserName from '../../components/UserName';
import { HeadphonesIcon, HeadphonesOffIcon, MicIcon, MicOffIcon, PhoneIcon, PhoneOffIcon, VolumeIcon } from '../../components/icons';
import { useCall, useCallLevels } from './useCall';
import './CallPanel.css';

// The call of the open conversation: participants (green ring while speaking),
// per-user volume and the call controls. Shown while a call is going on in the group.
export default function CallPanel({ groupId, members }) {
  const { speaking } = useCallLevels();
  const { call, activeCalls, volumes, muted, deafened, join, leave, toggleMute, toggleDeafen, setVolume } = useCall();
  const [volumeFor, setVolumeFor] = useState(null);

  const inThisCall = call.status !== 'idle' && call.groupId === groupId;
  const participantIds = inThisCall ? call.participants.map((p) => p.user_id) : (activeCalls[groupId] ?? []);

  if (!inThisCall && participantIds.length === 0) return null;

  const memberById = new Map(members.map((member) => [member.id, member]));
  const stateOf = (userId) => (inThisCall ? call.participants.find((p) => p.user_id === userId) : null);

  return (
    <section className="call-panel" aria-label="Voice call">
      <ul className="call-panel__tiles">
        {participantIds.map((userId) => {
          const member = memberById.get(userId) ?? { id: userId, name: 'Unknown' };
          const state = stateOf(userId);
          const isSpeaking = speaking.has(userId);
          const connecting = state && !state.self && state.connectionState !== 'connected';
          return (
            <li
              key={userId}
              className={`call-tile${isSpeaking ? ' is-speaking' : ''}${connecting ? ' is-connecting' : ''}`}
              onContextMenu={(event) => {
                if (!inThisCall || state?.self) return;
                event.preventDefault();
                setVolumeFor(volumeFor === userId ? null : userId);
              }}
            >
              <Avatar user={member} size={64} />
              <span className="call-tile__name">
                <UserName user={member} />
                {isSpeaking && <span className="sr-only"> (speaking)</span>}
              </span>
              <span className="call-tile__badges">
                {state?.muted && <MicOffIcon size={16} aria-hidden={false} aria-label="Muted" role="img" />}
                {state?.deafened && <HeadphonesOffIcon size={16} aria-hidden={false} aria-label="Deafened" role="img" />}
                {connecting && <span className="call-tile__connecting">Connecting…</span>}
              </span>
              {inThisCall && !state?.self && (
                <button
                  type="button"
                  className="call-tile__volume-button"
                  aria-label={`Volume of ${member.name}`}
                  aria-expanded={volumeFor === userId}
                  onClick={() => setVolumeFor(volumeFor === userId ? null : userId)}
                >
                  <VolumeIcon size={16} />
                </button>
              )}
              {volumeFor === userId && (
                <label className="call-tile__volume">
                  <span className="sr-only">Volume of {member.name}</span>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={5}
                    value={Math.round((volumes[userId] ?? 1) * 100)}
                    onChange={(event) => setVolume(userId, Number(event.target.value) / 100)}
                    autoFocus
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setVolumeFor(null);
                    }}
                  />
                  <output>{Math.round((volumes[userId] ?? 1) * 100)}%</output>
                </label>
              )}
            </li>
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
