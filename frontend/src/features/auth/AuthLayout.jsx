import { LayersIcon, LogoIcon } from '../../components/icons';
import wandUrl from '../../assets/wand.png';
import './AuthLayout.css';

const CURRENT_YEAR = new Date().getFullYear();

// Shared frame of the auth screens: neon background, card with logo and wand, footer.
export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <main className="auth-main">
        <div className="auth-card">
          <h1 className="auth-brand">
            <LogoIcon className="auth-brand__logo" />
            <span>Hellmione</span>
          </h1>

          <img src={wandUrl} alt="" className="auth-wand" />

          {children}
        </div>
      </main>

      <footer className="auth-footer">
        <span>Copyright © {CURRENT_YEAR}. All rights reserved.</span>
        <span className="auth-footer__powered">
          <LayersIcon />
          Powered by ELDER MIC
        </span>
      </footer>
    </div>
  );
}
