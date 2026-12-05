import { Link, Outlet } from 'react-router';
import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import {
  FileIcon,
  GearIcon,
  HeadphonesIcon,
  MessagesIcon,
  MicIcon,
  PlusIcon,
  UserPlusIcon,
  UsersIcon,
} from '../../components/icons';
import { useProfile } from '../profile/useProfile';
import './AppShell.css';

const COMING_SOON = 'Coming soon';

// Main layout. Groups, messages and members are placeholders until the chat is ported;
// settings open as a modal route inside it (<Outlet />).
export default function AppShell() {
  const { profile } = useProfile();

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-header__logo">Hellmione</span>
        <nav className="app-header__actions" aria-label="Main">
          <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Friends">
            <UserPlusIcon />
          </button>
          <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Groups">
            <UsersIcon />
          </button>
          <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Files">
            <FileIcon />
          </button>
        </nav>
      </header>

      <div className="app-body">
        <aside className="app-sidebar" aria-label="Conversations">
          <div className="app-sidebar__actions">
            <button type="button" className="pill-button" disabled title={COMING_SOON}>
              <UsersIcon /> Groups
            </button>
            <button type="button" className="pill-button" disabled title={COMING_SOON}>
              <PlusIcon /> Create group
            </button>
          </div>

          <div className="app-sidebar__list">
            <p className="empty-hint">Your conversations will appear here.</p>
          </div>

          <section className="user-bar" aria-label="Your account">
            {profile && (
              <>
                <Avatar user={profile} size={44} showStatus />
                <NameplateBanner url={profile.nameplate_url} className="user-bar__identity">
                  <UserName user={profile} className="user-bar__name" />
                  {profile.title && <span className="user-bar__title">{profile.title}</span>}
                </NameplateBanner>
              </>
            )}
            <div className="user-bar__actions">
              <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Microphone">
                <MicIcon />
              </button>
              <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Headphones">
                <HeadphonesIcon />
              </button>
              <Link to="/settings/profile" className="square-button" aria-label="Settings" title="Settings">
                <GearIcon />
              </Link>
            </div>
          </section>
        </aside>

        <main className="app-chat">
          <div className="app-chat__empty">
            <MessagesIcon size={56} />
            <h1>Welcome to Hellmione{profile ? `, ${profile.name}` : ''}!</h1>
            <p>Select a conversation to start chatting.</p>
          </div>
          <div className="app-chat__composer">
            <input type="text" placeholder="Type or paste your content here!" disabled aria-label="Message" />
          </div>
        </main>

        <aside className="app-members" aria-label="Members">
          <h2 className="app-members__title">Members</h2>
          {profile && (
            <ul className="member-list">
              <li className="member-list__item">
                <Avatar user={profile} size={36} showStatus />
                <NameplateBanner url={profile.nameplate_url} className="member-list__identity">
                  <UserName user={profile} className="member-list__name" />
                </NameplateBanner>
              </li>
            </ul>
          )}
        </aside>
      </div>

      <Outlet />
    </div>
  );
}
