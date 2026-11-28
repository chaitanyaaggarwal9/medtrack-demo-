import type { Config, Context } from '@netlify/functions';
import { createAuthHandler } from '../lib/auth-handler.ts';
import { requireUser } from '../lib/auth.ts';
import { getDb } from '../lib/db.ts';
import { verifyGoogleIdToken } from '../lib/google.ts';
import { createUserRepo } from '../lib/repo.ts';
import { verifyTurnstile } from '../lib/turnstile.ts';

// POST /api/auth/google (Turnstile + Google -> session cookie),
// GET /api/auth/me (who is signed in), POST /api/auth/logout.
const handler = createAuthHandler({
  verifyTurnstile,
  verifyGoogleIdToken,
  users: createUserRepo(getDb),
  getUserId: requireUser,
});

export default (req: Request, context: Context) => handler(req, context.ip);

export const config: Config = {
  path: ['/api/auth/google', '/api/auth/me', '/api/auth/logout'],
};
