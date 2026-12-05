import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchProfile } from '../../api/profile';
import { ProfileContext } from './ProfileContext';

// The logged-in user's full profile (pictures, nameplate, title…), shared by the
// user bar, member list and settings.
export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('loading');

  const reload = useCallback(async () => {
    try {
      setProfile(await fetchProfile());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchProfile()
      .then((loaded) => {
        if (!cancelled) {
          setProfile(loaded);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Merge partial updates (e.g. { nameplate_url }) into the profile
  const patchProfile = useCallback((changes) => {
    setProfile((current) => (current ? { ...current, ...changes } : current));
  }, []);

  const value = useMemo(
    () => ({ profile, status, setProfile, patchProfile, reload }),
    [profile, status, patchProfile, reload],
  );

  return <ProfileContext value={value}>{children}</ProfileContext>;
}
