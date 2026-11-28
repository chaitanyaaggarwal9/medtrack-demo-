import { createSessionToken } from '../../netlify/lib/session.ts';

/** A fake secret for tests only (never used in a real environment). */
export const TEST_SECRET = 'test-secret-that-is-at-least-32-characters-long';

/** A Cookie header for a signed-in user (needs SESSION_SECRET stubbed). */
export async function cookieFor(userId: string): Promise<string> {
  return `session=${await createSessionToken(userId)}`;
}
