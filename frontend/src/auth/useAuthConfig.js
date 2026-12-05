import { useEffect, useState } from 'react';
import { fetchAuthConfig } from '../api/auth';

// Public auth settings. `registrationEnabled` is null while loading,
// and false if the request fails (hide registration rather than show a broken link).
export function useAuthConfig() {
  const [registrationEnabled, setRegistrationEnabled] = useState(null);

  useEffect(() => {
    let cancelled = false;

    fetchAuthConfig()
      .then((config) => {
        if (!cancelled) setRegistrationEnabled(Boolean(config?.registration_enabled));
      })
      .catch(() => {
        if (!cancelled) setRegistrationEnabled(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { registrationEnabled };
}
