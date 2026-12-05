import { PhoneIcon, PhoneOffIcon } from '../../components/icons';
import { useCall } from './useCall';

// Phone button of the chat header: start/join the group's call, or leave it
export default function CallButton({ groupId }) {
  const { call, activeCalls, join, leave } = useCall();
  const inThisCall = call.status !== 'idle' && call.groupId === groupId;
  const ongoing = (activeCalls[groupId] ?? []).length > 0;

  if (inThisCall) {
    return (
      <button type="button" className="square-button chat-header__call is-leave" onClick={leave} aria-label="Leave call" title="Leave call">
        <PhoneOffIcon />
      </button>
    );
  }

  const label = ongoing ? 'Join call' : 'Start call';
  return (
    <button
      type="button"
      className="square-button chat-header__call"
      onClick={() => join(groupId)}
      disabled={call.status === 'joining'}
      aria-label={label}
      title={label}
    >
      <PhoneIcon />
    </button>
  );
}
