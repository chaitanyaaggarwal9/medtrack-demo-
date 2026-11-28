import type { SessionDto } from '../../src/lib/api-types.ts';
import { googleSignInSchema } from '../../src/lib/validation.ts';
import { checkSameOrigin } from './auth.ts';
import type { GoogleUser } from './google.ts';
import {
  HttpError,
  methodNotAllowed,
  parseOr400,
  readJson,
  withErrors,
} from './http.ts';
import type { UserRepo } from './repo.ts';
import {
  clearSessionCookie,
  createSessionToken,
  sessionCookie,
} from './session.ts';

/**
 * The sign-in API, with every outside service passed in so tests can use
 * fakes: Turnstile, Google, the users table and requireUser.
 */
export type AuthDeps = {
  verifyTurnstile: (token: string, ip?: string) => Promise<boolean>;
  verifyGoogleIdToken: (idToken: string) => Promise<GoogleUser | null>;
  users: UserRepo;
  getUserId: (req: Request) => Promise<string>;
};

const NOT_FOUND = 'We could not find that page.';

/** Answers about who is signed in must never be cached. */
function noStore(res: Response): Response {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

/** /api/auth/google, /api/auth/me and /api/auth/logout */
export function createAuthHandler(deps: AuthDeps) {
  const handle = withErrors(async (req: Request, ip?: string) => {
    const path = new URL(req.url).pathname.replace(/\/+$/, '');

    if (path === '/api/auth/google') {
      if (req.method !== 'POST') return methodNotAllowed(['POST']);
      checkSameOrigin(req);
      const input = parseOr400(googleSignInSchema, await readJson(req));

      // 1. Turnstile first: bots never reach Google or the database.
      if (!(await deps.verifyTurnstile(input.turnstileToken, ip))) {
        throw new HttpError(
          400,
          'Please complete the check that you are a person, then try again.',
        );
      }
      // 2. Google ID token, checked on the server.
      const google = await deps.verifyGoogleIdToken(input.credential);
      if (!google) {
        throw new HttpError(401, 'Google sign-in failed. Please try again.');
      }
      // 3. Our user, found or created by the stable Google id ("sub").
      const userId = await deps.users.findOrCreateByGoogleSub(
        google.sub,
        google.email,
      );
      const body: SessionDto = { email: google.email };
      return Response.json(body, {
        headers: {
          'Set-Cookie': sessionCookie(await createSessionToken(userId)),
        },
      });
    }

    if (path === '/api/auth/me') {
      if (req.method !== 'GET') return methodNotAllowed(['GET']);
      const userId = await deps.getUserId(req);
      const email = await deps.users.getEmail(userId);
      if (email === null) {
        // Valid cookie, but the user no longer exists: sign them out.
        return Response.json(
          { error: 'Please sign in.' },
          { status: 401, headers: { 'Set-Cookie': clearSessionCookie() } },
        );
      }
      const body: SessionDto = { email };
      return Response.json(body);
    }

    if (path === '/api/auth/logout') {
      if (req.method !== 'POST') return methodNotAllowed(['POST']);
      checkSameOrigin(req);
      // Works even when already signed out.
      return new Response(null, {
        status: 204,
        headers: { 'Set-Cookie': clearSessionCookie() },
      });
    }

    throw new HttpError(404, NOT_FOUND);
  });

  return async (req: Request, ip?: string) => noStore(await handle(req, ip));
}
