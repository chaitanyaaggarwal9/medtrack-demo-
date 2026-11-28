// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../../netlify/functions/auth.ts';
import { createAuthHandler } from '../../netlify/lib/auth-handler.ts';
import type { UserRepo } from '../../netlify/lib/repo.ts';
import { verifySessionToken } from '../../netlify/lib/session.ts';
import { cookieFor, TEST_SECRET } from './auth-helpers.ts';
import { readBody, USER_A } from './fake-repos.ts';

const ORIGIN = 'https://medtrack.example';
const GOOD = { credential: 'google-id-token', turnstileToken: 'ts-token' };

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('APP_ENV', 'production');
});
afterEach(() => vi.unstubAllEnvs());

function setup({
  turnstileOk = true,
  googleUser = { sub: 'google-sub-a', email: 'a@example.com' } as {
    sub: string;
    email: string;
  } | null,
  emailInDb = 'a@example.com' as string | null,
  userExists = true,
} = {}) {
  const verifyTurnstile = vi.fn(async () => turnstileOk);
  const verifyGoogleIdToken = vi.fn(async () => googleUser);
  // USER_A's session version, as the users table would hold it.
  const versions = new Map<string, number>(userExists ? [[USER_A, 0]] : []);
  const users: UserRepo = {
    findOrCreateByGoogleSub: vi.fn(async () => {
      if (!versions.has(USER_A)) versions.set(USER_A, 0);
      return { id: USER_A, sessionVersion: versions.get(USER_A) ?? 0 };
    }),
    getEmail: vi.fn(async () => emailInDb),
    getSessionVersion: vi.fn(async (id: string) => versions.get(id) ?? null),
    endSessions: vi.fn(async (id: string) => {
      const v = versions.get(id);
      if (v !== undefined) versions.set(id, v + 1);
    }),
  };
  const handler = createAuthHandler({
    verifyTurnstile,
    verifyGoogleIdToken,
    users,
  });
  const call = (
    method: string,
    path: string,
    {
      body,
      cookie,
      origin = ORIGIN,
    }: {
      body?: unknown;
      cookie?: string;
      origin?: string;
    } = {},
  ) =>
    handler(
      new Request(`${ORIGIN}${path}`, {
        method,
        headers: {
          ...(cookie ? { cookie } : {}),
          ...(method === 'GET' ? {} : { origin }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      '203.0.113.7',
    );
  return { call, verifyTurnstile, verifyGoogleIdToken, users, versions };
}

const tokenFrom = (res: Response) =>
  /^session=([^;]*)/.exec(res.headers.get('set-cookie') ?? '')?.[1] ?? '';

describe('/api/auth', () => {
  it('is routed at google, me and logout', () => {
    expect(config.path).toEqual([
      '/api/auth/google',
      '/api/auth/me',
      '/api/auth/logout',
    ]);
  });

  describe('POST /api/auth/google', () => {
    it('signs in: checks Turnstile, then Google, then sets the cookie', async () => {
      const { call, verifyTurnstile, verifyGoogleIdToken, users } = setup();
      const res = await call('POST', '/api/auth/google', { body: GOOD });

      expect(res.status).toBe(200);
      expect(await readBody(res)).toEqual({ email: 'a@example.com' });
      expect(verifyTurnstile).toHaveBeenCalledWith('ts-token', '203.0.113.7');
      expect(verifyGoogleIdToken).toHaveBeenCalledWith('google-id-token');
      expect(users.findOrCreateByGoogleSub).toHaveBeenCalledWith(
        'google-sub-a',
        'a@example.com',
      );
      const cookie = res.headers.get('set-cookie') ?? '';
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('SameSite=Lax');
      expect(await verifySessionToken(tokenFrom(res))).toEqual({
        userId: USER_A,
        version: 0,
      });
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    it('Turnstile fails: 400, and Google and the database are never called', async () => {
      const { call, verifyGoogleIdToken, users } = setup({
        turnstileOk: false,
      });
      const res = await call('POST', '/api/auth/google', { body: GOOD });
      expect(res.status).toBe(400);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(verifyGoogleIdToken).not.toHaveBeenCalled();
      expect(users.findOrCreateByGoogleSub).not.toHaveBeenCalled();
    });

    it('a bad Google token: 401, no user created, no cookie', async () => {
      const { call, users } = setup({ googleUser: null });
      const res = await call('POST', '/api/auth/google', { body: GOOD });
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(users.findOrCreateByGoogleSub).not.toHaveBeenCalled();
    });

    it.each([
      ['missing fields', {}],
      ['empty tokens', { credential: '', turnstileToken: '' }],
      ['extra fields', { ...GOOD, userId: USER_A }],
      ['too long', { ...GOOD, credential: 'x'.repeat(5000) }],
    ])('400 for a bad body (%s), before any check runs', async (_, body) => {
      const { call, verifyTurnstile } = setup();
      const res = await call('POST', '/api/auth/google', { body });
      expect(res.status).toBe(400);
      expect(verifyTurnstile).not.toHaveBeenCalled();
    });

    it('403 when posted from another site (login CSRF)', async () => {
      const { call, verifyTurnstile } = setup();
      const res = await call('POST', '/api/auth/google', {
        body: GOOD,
        origin: 'https://evil.example',
      });
      expect(res.status).toBe(403);
      expect(verifyTurnstile).not.toHaveBeenCalled();
    });

    it('405 for GET', async () => {
      const { call } = setup();
      expect((await call('GET', '/api/auth/google')).status).toBe(405);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns my email when signed in', async () => {
      const { call } = setup();
      const res = await call('GET', '/api/auth/me', {
        cookie: await cookieFor(USER_A),
      });
      expect(res.status).toBe(200);
      expect(await readBody(res)).toEqual({ email: 'a@example.com' });
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    it('401 when signed out', async () => {
      const { call } = setup();
      const res = await call('GET', '/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    it('401 when the user no longer exists', async () => {
      const { call } = setup({ userExists: false });
      const res = await call('GET', '/api/auth/me', {
        cookie: await cookieFor(USER_A),
      });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the cookie: 204', async () => {
      const { call } = setup();
      const res = await call('POST', '/api/auth/logout', {
        cookie: await cookieFor(USER_A),
      });
      expect(res.status).toBe(204);
      expect(res.headers.get('set-cookie')).toMatch(/^session=; .*Max-Age=0/);
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    it('ends the session on the server: a copied cookie stops working', async () => {
      const { call, users } = setup();
      const copied = await cookieFor(USER_A);
      expect(
        (await call('GET', '/api/auth/me', { cookie: copied })).status,
      ).toBe(200);

      await call('POST', '/api/auth/logout', { cookie: copied });

      expect(users.endSessions).toHaveBeenCalledWith(USER_A);
      expect(
        (await call('GET', '/api/auth/me', { cookie: copied })).status,
      ).toBe(401);

      // Signing in again gives a new cookie that works.
      const signIn = await call('POST', '/api/auth/google', { body: GOOD });
      const fresh = `session=${tokenFrom(signIn)}`;
      expect(
        (await call('GET', '/api/auth/me', { cookie: fresh })).status,
      ).toBe(200);
      expect(
        (await call('GET', '/api/auth/me', { cookie: copied })).status,
      ).toBe(401);
    });

    it('a logout with a forged or old cookie changes nothing', async () => {
      const { call, users } = setup();
      await call('POST', '/api/auth/logout', { cookie: 'session=garbage' });
      await call('POST', '/api/auth/logout', {
        cookie: await cookieFor(USER_A, 7),
      });
      expect(users.endSessions).not.toHaveBeenCalled();
    });

    it('works when already signed out', async () => {
      const { call } = setup();
      expect((await call('POST', '/api/auth/logout')).status).toBe(204);
    });
  });

  it('404 for an unknown auth path', async () => {
    const { call } = setup();
    expect((await call('GET', '/api/auth/other')).status).toBe(404);
  });
});
