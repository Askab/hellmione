import { useEffect, useRef } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import {
  BellIcon,
  BrushIcon,
  CloseIcon,
  GearIcon,
  LockIcon,
  LogoutIcon,
  SmileIcon,
  UserIcon,
} from '../../components/icons';
import NotificationSettings from '../notifications/NotificationSettings';
import EmoticonSettings from './EmoticonSettings';
import PasswordSettings from './PasswordSettings';
import ProfileSettings from './ProfileSettings';
import StyleSettings from './StyleSettings';
import './SettingsModal.css';
import './settings.css';

const PAGES = [
  { id: 'profile', label: 'Profile', Icon: UserIcon, Component: ProfileSettings },
  { id: 'password', label: 'Password', Icon: LockIcon, Component: PasswordSettings },
  { id: 'style', label: 'Style', Icon: BrushIcon, Component: StyleSettings },
  { id: 'emoticons', label: 'Emoticons', Icon: SmileIcon, Component: EmoticonSettings },
  { id: 'notifications', label: 'Notifications', Icon: BellIcon, Component: NotificationSettings },
];

// Settings dialog, rendered over the current page at {basePath}/settings/:page
// (basePath is '' on the home page or /groups/:id in a conversation).
export default function SettingsModal({ basePath = '' }) {
  const { page } = useParams();
  const navigate = useNavigate();
  const close = () => navigate(basePath || '/');
  const { logout } = useAuth();
  const dialogRef = useRef(null);

  const current = PAGES.find((item) => item.id === page);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') navigate(basePath || '/');
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigate, basePath]);

  if (!current) return <Navigate to={`${basePath}/settings/profile`} replace />;

  const { Component } = current;

  return (
    <div
      className="settings-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <header className="settings-modal__header">
          <GearIcon size={28} className="settings-modal__gear" />
          <h2 id="settings-title">Settings</h2>
          <button
            type="button"
            className="icon-button settings-modal__close"
            onClick={close}
            aria-label="Close settings"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="settings-modal__body">
          <nav className="settings-nav" aria-label="Settings sections">
            {PAGES.map(({ id, label, Icon }) => (
              <NavLink key={id} to={`${basePath}/settings/${id}`} className="settings-nav__link">
                <Icon />
                <span>{label}</span>
              </NavLink>
            ))}
            <hr />
            <button type="button" className="settings-nav__link settings-nav__logout" onClick={logout}>
              <LogoutIcon />
              <span>Logout</span>
            </button>
          </nav>

          <section className="settings-content">
            <Component />
          </section>
        </div>
      </div>
    </div>
  );
}
