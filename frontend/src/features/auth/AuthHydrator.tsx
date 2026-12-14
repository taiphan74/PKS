import { useEffect, type ReactNode } from 'react';
import { ApiClientError } from '@/lib/errors';
import { fetchMeRequest } from './auth.api';
import { useAuthStore } from './auth.store';

export function AuthHydrator({ children }: { children: ReactNode }) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setHydrating = useAuthStore((state) => state.setHydrating);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    if (!token) {
      setHydrating(false);
      return;
    }

    if (user) {
      setHydrating(false);
      return;
    }

    let cancelled = false;
    setHydrating(true);

    fetchMeRequest()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
          setHydrating(false);
        }
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiClientError && (error.status === 401 || error.status === 404)) {
          clearSession();
        } else {
          setHydrating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user, setUser, setHydrating, clearSession]);

  return <>{children}</>;
}
