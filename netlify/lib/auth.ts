import { HttpError } from './http.ts';
import { readCookie, SESSION_COOKIE, verifySessionToken } from './session.ts';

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

/**
 * The ONLY way an API function learns who is asking: the signed session
 * cookie. No cookie, a tampered cookie or an expired one = 401.
 */
export async function requireUser(req: Request): Promise<string> {
  checkSameOrigin(req);
  const token = readCookie(req, SESSION_COOKIE);
  const userId = token ? await verifySessionToken(token) : null;
  if (!userId) throw new HttpError(401, 'Please sign in.');
  return userId;
}
