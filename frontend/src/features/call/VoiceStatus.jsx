import { Link } from 'react-router';
import { PhoneOffIcon, VideoIcon } from '../../components/icons';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';
import { useGroups } from '../chat/useGroups';
import { useCall, useCallLevels } from './useCall';

const QUALITY_LABEL = { good: 'Good connection', mid: 'Unstable connection', bad: 'Poor connection', unknown: 'Checking connection' };

// "Voice Connected" panel above the user bar while in a call (like Discord)
export default function VoiceStatus() {
  const { call, leave } = useCall();
  const { quality } = useCallLevels();
  const { groups } = useGroups();

  if (call.status === 'idle') return null;

  const group = groups.find((item) => item.id === call.groupId);
  const connecting = call.status === 'joining';

  return (
    <section className={`voice-status voice-status--${connecting ? 'connecting' : quality}`} aria-label="Voice connection">
      <div className="voice-status__text">
        <span className="voice-status__state" title={connecting ? undefined : QUALITY_LABEL[quality]}>
          {connecting ? 'Connecting…' : 'Voice Connected'}
          {!connecting && <span className="sr-only"> ({QUALITY_LABEL[quality]})</span>}
          {(call.camera || call.screen) && (
            <span className="voice-status__media">
              {call.camera && <VideoIcon size={14} aria-hidden={false} role="img" aria-label="Camera on" />}
              {call.screen && <span className="live-badge">Live</span>}
            </span>
          )}
        </span>
        {group && (
          <Link
            to={`/groups/${group.id}`}
            className="voice-status__group"
            dangerouslySetInnerHTML={{ __html: sanitizeInlineHtml(group.name_html) }}
          />
        )}
      </div>
      <button type="button" className="icon-button voice-status__leave" onClick={leave} aria-label="Disconnect" title="Disconnect">
        <PhoneOffIcon size={20} />
      </button>
    </section>
  );
}
