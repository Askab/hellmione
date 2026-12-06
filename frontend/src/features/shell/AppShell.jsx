import { useState } from 'react';
import { Link, Outlet, useParams } from 'react-router';
import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import {
  FileIcon,
  GearIcon,
  HeadphonesIcon,
  HeadphonesOffIcon,
  MicIcon,
  MicOffIcon,
} from '../../components/icons';
import { useCall } from '../call/useCall';
import VoiceStatus from '../call/VoiceStatus';
import GroupList from '../chat/GroupList';
import { statusOf } from '../chat/statuses';
import FriendsButton from '../friends/FriendsButton';
import ConversationFilter from '../groups/ConversationFilter';
import CreateGroupButton from '../groups/CreateGroupButton';
import { useProfile } from '../profile/useProfile';
import { useGroups } from '../chat/useGroups';
import PushPromptBanner from '../notifications/PushPromptBanner';
import { useUnreadIndicator } from '../notifications/useUnreadIndicator';
import SettingsModal from '../settings/SettingsModal';
import './AppShell.css';

const COMING_SOON = 'Coming soon';

// Main layout: header, conversation sidebar with the user bar, and the routed content
// (<Outlet />: ChatHome or ChatView). Settings open as a dialog on top of the current page.
export default function AppShell() {
  const { profile } = useProfile();
  const { muted, deafened, toggleMute, toggleDeafen } = useCall();
  const { groupId, page } = useParams();
  const basePath = groupId ? `/groups/${groupId}` : '';
  const [listFilter, setListFilter] = useState('all'); // all | groups | chats
  // "(3) Hellmione" and the favicon badge
  useUnreadIndicator(useGroups().groups);

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-header__logo">Hellmione</span>
        <nav className="app-header__actions" aria-label="Main">
          <FriendsButton />
          <CreateGroupButton />
          <button type="button" className="square-button" disabled title={COMING_SOON} aria-label="Files">
            <FileIcon />
          </button>
        </nav>
      </header>

      <PushPromptBanner />

      <div className="app-body">
        <aside className="app-sidebar" aria-label="Conversations">
          <div className="app-sidebar__actions">
            <ConversationFilter value={listFilter} onChange={setListFilter} />
          </div>

          <nav className="app-sidebar__list" aria-label="Conversation list">
            <GroupList filter={listFilter} />
          </nav>

          <VoiceStatus />

          <section className="user-bar" aria-label="Your account">
            {profile && (
              <NameplateBanner url={profile.nameplate_url} className="user-bar__plate">
                {/* My chosen status (Invisible shows as such to me) */}
                <Avatar user={profile} size={44} status={statusOf(profile.preferred_status_id || profile.status_id)} />
                <span className="user-bar__identity">
                  <UserName user={profile} className="user-bar__name" />
                  {profile.title && <span className="user-bar__title">{profile.title}</span>}
                </span>
              </NameplateBanner>
            )}
            <div className="user-bar__actions">
              <button
                type="button"
                className={`square-button${muted ? ' is-off' : ''}`}
                onClick={toggleMute}
                aria-pressed={muted}
                aria-label={muted ? 'Unmute' : 'Mute'}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <MicOffIcon /> : <MicIcon />}
              </button>
              <button
                type="button"
                className={`square-button${deafened ? ' is-off' : ''}`}
                onClick={toggleDeafen}
                aria-pressed={deafened}
                aria-label={deafened ? 'Undeafen' : 'Deafen'}
                title={deafened ? 'Undeafen' : 'Deafen'}
              >
                {deafened ? <HeadphonesOffIcon /> : <HeadphonesIcon />}
              </button>
              <Link to={`${basePath}/settings/profile`} className="square-button" aria-label="Settings" title="Settings">
                <GearIcon />
              </Link>
            </div>
          </section>
        </aside>

        <Outlet />
      </div>

      {page && <SettingsModal basePath={basePath} />}
    </div>
  );
}
