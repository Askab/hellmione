import { MessagesIcon } from '../../components/icons';
import { useProfile } from '../profile/useProfile';

// Shown when no conversation is open
export default function ChatHome() {
  const { profile } = useProfile();

  return (
    <main className="app-chat app-chat--home">
      <div className="app-chat__empty">
        <MessagesIcon size={56} />
        <h1>Welcome to Hellmione{profile ? `, ${profile.name}` : ''}!</h1>
        <p>Select a conversation to start chatting.</p>
      </div>
    </main>
  );
}
