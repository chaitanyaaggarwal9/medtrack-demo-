import { HttpError } from './http.ts';
import {
  readCookie,
  SESSION_COOKIE,
  verifySessionToken,
  type Session,
} from './session.ts';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Blocks a change request sent from another site. SameSite=Lax already
 * keeps the cookie off cross-site POSTs; this is a second lock. Browsers
 * always send Origin on these requests, so a different one is refused.
 */
export function checkSameOrigin(req: Request): void {
  if (!UNSAFE_METHODS.has(req.method)) return;
  const origin = req.headers.get('origin');
  if (origin === null) return; // not a browser cross-site request
  // Compare host (name + port) only: behind a proxy the scheme seen here
  // can differ from the one the browser used.
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    host = ''; // "null" or garbage: refuse
  }
  if (host !== new URL(req.url).host) {
    throw new HttpError(403, 'That request is not allowed.');
  }
}

/** The user's current session version, or null if the user is gone. */
export type GetSessionVersion = (userId: string) => Promise<number | null>;

/**
 * The signed-in session from the cookie, or null. A cookie only counts
 * while its version matches the user's row: signing out raises the
 * version, so old (or copied) cookies stop working at once.
 */
export async function readSession(
  req: Request,
  getSessionVersion: GetSessionVersion,
): Promise<Session | null> {
  const token = readCookie(req, SESSION_COOKIE);
  const session = token ? await verifySessionToken(token) : null;
  if (!session) return null;
  const current = await getSessionVersion(session.userId);
  return current === session.version ? session : null;
}

/**
 * Builds requireUser: the ONLY way an API function learns who is asking.
 * No cookie, a tampered, expired or signed-out cookie, or a deleted user
 * = 401.
 */
export function createRequireUser(getSessionVersion: GetSessionVersion) {
  return async function requireUser(req: Request): Promise<string> {
    checkSameOrigin(req);
    const session = await readSession(req, getSessionVersion);
    if (!session) throw new HttpError(401, 'Please sign in.');
    return session.userId;
  };
}
