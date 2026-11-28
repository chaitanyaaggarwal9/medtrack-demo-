import { createRequireUser } from '../../netlify/lib/auth.ts';
import { createSessionToken } from '../../netlify/lib/session.ts';

/** A fake secret for tests only (never used in a real environment). */
export const TEST_SECRET = 'test-secret-that-is-at-least-32-characters-long';

/** A Cookie header for a signed-in user (needs SESSION_SECRET stubbed). */
export async function cookieFor(userId: string, version = 0): Promise<string> {
  return `session=${await createSessionToken({ userId, version })}`;
}

/**
 * The real requireUser logic with an in-memory session-version table.
 * Users not in the table do not exist (deleted).
 */
export function testRequireUser(versions: Map<string, number>) {
  return createRequireUser(async (userId) => versions.get(userId) ?? null);
}
