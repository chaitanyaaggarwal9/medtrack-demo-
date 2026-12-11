import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../lib/auth-context.ts';
import AppShell from './AppShell.tsx';
import { SkeletonList } from './ui/Skeleton.tsx';

/**
 * Wraps pages that show the user's data. Signed out = sent to /login,
 * which brings them back here after signing in. (The API checks the
 * session too: this is for a clear page, not the security boundary.)
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { pathname, search } = useLocation();

  if (auth === null) throw new Error('RequireAuth needs an AuthProvider');

  if (auth.status === 'loading') {
    return (
      <AppShell title="Loading">
        <p role="status" className="text-lg text-quiet">
          Checking that you are signed in…
        </p>
        <SkeletonList />
      </AppShell>
    );
  }

  if (auth.status === 'signedOut') {
    const next = encodeURIComponent(`${pathname}${search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return children;
}
