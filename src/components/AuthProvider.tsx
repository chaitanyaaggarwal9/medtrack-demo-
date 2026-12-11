import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import { api, setUnauthorizedHandler } from '../lib/api.ts';
import {
  AuthContext,
  type AuthState,
  type AuthValue,
} from '../lib/auth-context.ts';

/**
 * Asks the server who is signed in (GET /api/auth/me). The session itself
 * lives in an HttpOnly cookie that this code can never read; we only keep
 * the email to show it.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .me()
      .then(({ email }) => {
        if (active) setState({ status: 'signedIn', email });
      })
      .catch(() => {
        // 401 = signed out. Anything else (offline, server down): also
        // treat as signed out and show the login page, never stale data.
        if (active) setState({ status: 'signedOut' });
      });
    return () => {
      active = false;
    };
  }, []);

  // A data request that answers 401 means the session ended.
  useEffect(() => {
    setUnauthorizedHandler(() => setState({ status: 'signedOut' }));
    return () => setUnauthorizedHandler(undefined);
  }, []);

  const signedIn = useCallback(
    (email: string) => setState({ status: 'signedIn', email }),
    [],
  );

  // Only marks signed out once the server has cleared the cookie, so a
  // failed sign-out (offline) is never shown as a success.
  // Goes to the home page in the same update, so the route guard never
  // flashes the login page.
  const signOut = useCallback(async () => {
    await api.signOut();
    // React Router moves pages in a transition; the state change goes in
    // the same one so both land together.
    startTransition(() => {
      navigate('/', { replace: true });
      setState({ status: 'signedOut' });
    });
  }, [navigate]);

  const value = useMemo<AuthValue>(
    () => ({ ...state, signedIn, signOut }),
    [state, signedIn, signOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
