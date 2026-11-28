import type { SessionDto } from '../../src/lib/api-types.ts';
import { googleSignInSchema } from '../../src/lib/validation.ts';
import { checkSameOrigin, createRequireUser, readSession } from './auth.ts';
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
};

const NOT_FOUND = 'We could not find that page.';

/** /api/auth/google, /api/auth/me and /api/auth/logout */
export function createAuthHandler(deps: AuthDeps) {
  const requireUser = createRequireUser((id) =>
    deps.users.getSessionVersion(id),
  );

  return withErrors(async (req: Request, ip?: string) => {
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
      const user = await deps.users.findOrCreateByGoogleSub(
        google.sub,
        google.email,
      );
      const token = await createSessionToken({
        userId: user.id,
        version: user.sessionVersion,
      });
      const body: SessionDto = { email: google.email };
      return Response.json(body, {
        headers: { 'Set-Cookie': sessionCookie(token) },
      });
    }

    if (path === '/api/auth/me') {
      if (req.method !== 'GET') return methodNotAllowed(['GET']);
      const userId = await requireUser(req);
      const email = await deps.users.getEmail(userId);
      if (email === null) throw new HttpError(401, 'Please sign in.');
      const body: SessionDto = { email };
      return Response.json(body);
    }

    if (path === '/api/auth/logout') {
      if (req.method !== 'POST') return methodNotAllowed(['POST']);
      checkSameOrigin(req);
      // End the session on the server too, so a copied cookie stops
      // working. Works even when already signed out.
      const session = await readSession(req, (id) =>
        deps.users.getSessionVersion(id),
      );
      if (session) await deps.users.endSessions(session.userId);
      return new Response(null, {
        status: 204,
        headers: { 'Set-Cookie': clearSessionCookie() },
      });
    }

    throw new HttpError(404, NOT_FOUND);
  });
}
