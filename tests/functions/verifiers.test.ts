// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const verifyIdToken = vi.fn();
vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
  },
}));

const { verifyGoogleIdToken } = await import('../../netlify/lib/google.ts');
const { verifyTurnstile } = await import('../../netlify/lib/turnstile.ts');
const { HttpError } = await import('../../netlify/lib/http.ts');

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  verifyIdToken.mockReset();
});

describe('verifyTurnstile', () => {
  beforeEach(() => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-turnstile-secret');
    vi.stubEnv('APP_ENV', 'development');
    vi.stubEnv('APP_URL', 'https://dev--medtrack.example');
  });

  const solvedOn = (hostname: string) => () =>
    Response.json({ success: true, hostname });

  it('sends the secret, token and ip to Cloudflare and trusts success: true', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ success: true, hostname: 'dev--medtrack.example' }),
    );
    vi.stubGlobal('fetch', fetchMock);
    expect(await verifyTurnstile('tok', '203.0.113.7')).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    );
    const body = init.body as URLSearchParams;
    expect(body.get('secret')).toBe('test-turnstile-secret');
    expect(body.get('response')).toBe('tok');
    expect(body.get('remoteip')).toBe('203.0.113.7');
  });

  it.each([
    ['success false', () => Response.json({ success: false })],
    ['a string "true"', () => Response.json({ success: 'true' })],
    ['an HTTP error', () => new Response('no', { status: 500 })],
    ['not JSON', () => new Response('<html>')],
  ])('returns false for %s', async (_, reply) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => reply()),
    );
    expect(await verifyTurnstile('tok')).toBe(false);
  });

  it('returns false for a token solved on another site', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => solvedOn('evil.example')()),
    );
    expect(await verifyTurnstile('tok')).toBe(false);
  });

  it('skips the hostname check locally (Cloudflare test keys)', async () => {
    vi.stubEnv('APP_ENV', 'local');
    vi.stubEnv('APP_URL', '');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => solvedOn('example.com')()),
    );
    expect(await verifyTurnstile('tok')).toBe(true);
  });

  it('fails closed (500) on a live site without APP_URL', async () => {
    vi.stubEnv('APP_URL', '');
    await expect(verifyTurnstile('tok')).rejects.toBeInstanceOf(HttpError);
  });

  it('returns false when Cloudflare cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('network');
      }),
    );
    expect(await verifyTurnstile('tok')).toBe(false);
  });

  it('fails closed (500) without TURNSTILE_SECRET_KEY', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    await expect(verifyTurnstile('tok')).rejects.toBeInstanceOf(HttpError);
  });
});

describe('verifyGoogleIdToken', () => {
  beforeEach(() =>
    vi.stubEnv('GOOGLE_CLIENT_ID', 'client-123.apps.googleusercontent.com'),
  );

  const ticket = (payload: object) => ({ getPayload: () => payload });

  it('checks the audience is OUR client id and returns sub + email', async () => {
    verifyIdToken.mockResolvedValue(
      ticket({ sub: '1234', email: 'a@example.com', email_verified: true }),
    );
    expect(await verifyGoogleIdToken('id-token')).toEqual({
      sub: '1234',
      email: 'a@example.com',
    });
    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'id-token',
      audience: 'client-123.apps.googleusercontent.com',
    });
  });

  it('returns null when Google rejects the token', async () => {
    verifyIdToken.mockRejectedValue(new Error('Wrong recipient'));
    expect(await verifyGoogleIdToken('id-token')).toBeNull();
  });

  it.each([
    ['an unverified email', { sub: '1', email: 'a@x', email_verified: false }],
    ['no email', { sub: '1', email_verified: true }],
    ['no sub', { email: 'a@x', email_verified: true }],
  ])('returns null for %s', async (_, payload) => {
    verifyIdToken.mockResolvedValue(ticket(payload));
    expect(await verifyGoogleIdToken('id-token')).toBeNull();
  });

  it('fails closed (500) without GOOGLE_CLIENT_ID', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', '');
    await expect(verifyGoogleIdToken('t')).rejects.toBeInstanceOf(HttpError);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });
});
