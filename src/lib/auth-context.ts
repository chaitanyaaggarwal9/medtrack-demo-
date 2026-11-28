import { createContext, useContext } from 'react';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedIn'; email: string }
  | { status: 'signedOut' };

export type AuthValue = AuthState & {
  /** Store the session after POST /api/auth/google succeeded. */
  signedIn: (email: string) => void;
  /** Ends the session on the server and here. */
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthValue | null>(null);

/** Who is signed in, or null outside an AuthProvider (e.g. some tests). */
export function useAuth(): AuthValue | null {
  return useContext(AuthContext);
}

/**
 * Where to go after signing in. Only our own /app pages are allowed, so a
 * crafted ?next=https://evil.example link cannot send people elsewhere.
 */
export function safeNext(next: string | null): string {
  if (next && /^\/app(?:[/?#]|$)/.test(next) && !next.includes('\\')) {
    return next;
  }
  return '/app';
}
