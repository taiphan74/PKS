import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiClientError } from '@/lib/errors';
import { fetchMeRequest } from './auth.api';
import { useAuthStore } from './auth.store';

export function AuthHydrator({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setHydrating = useAuthStore((state) => state.setHydrating);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    return useAuthStore.subscribe((next, prev) => {
      const signedOut = Boolean(prev.token) && !next.token;
      const switchedUser =
        Boolean(prev.user?.id) && Boolean(next.user?.id) && prev.user?.id !== next.user?.id;
      const switchedToken = Boolean(prev.token) && Boolean(next.token) && prev.token !== next.token;

      if (signedOut || switchedUser || switchedToken) {
        queryClient.removeQueries({ queryKey: ['admin'] });
        queryClient.removeQueries({ queryKey: ['enrollments'] });
        queryClient.removeQueries({ queryKey: ['courses', 'detail'] });
      }
    });
  }, [queryClient]);

  useEffect(() => {
    if (!token) {
      setHydrating(false);
      return;
    }

    if (user) {
      setHydrating(false);
      return;
    }

    const controller = new AbortController();
    setHydrating(true);

    fetchMeRequest(controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted && useAuthStore.getState().token === token) {
          setUser(profile);
          setHydrating(false);
        }
      })
      .catch((error) => {
        if (
          controller.signal.aborted ||
          useAuthStore.getState().token !== token ||
          (error instanceof DOMException && error.name === 'AbortError')
        ) {
          return;
        }
        if (error instanceof ApiClientError && (error.status === 401 || error.status === 404)) {
          clearSession();
        } else {
          setHydrating(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [token, user, setUser, setHydrating, clearSession]);

  return <>{children}</>;
}
