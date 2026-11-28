// @vitest-environment node
import { SignJWT, UnsecuredJWT } from 'jose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '../../netlify/lib/http.ts';
import {
  clearSessionCookie,
  createSessionToken,
  readCookie,
  SESSION_MAX_AGE,
  sessionCookie,
  verifySessionToken,
} from '../../netlify/lib/session.ts';
import { USER_A } from './fake-repos.ts';

import { TEST_SECRET } from './auth-helpers.ts';

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('APP_ENV', 'production');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('session token', () => {
  it('round-trips the user id and session version', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 3 });
    expect(await verifySessionToken(token)).toEqual({
      userId: USER_A,
      version: 3,
    });
  });

  it('refuses a token signed with our secret but for something else', async () => {
    const key = new TextEncoder().encode(TEST_SECRET);
    const base = () =>
      new SignJWT({ ver: 0 })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(USER_A)
        .setIssuedAt()
        .setExpirationTime('1h');
    const noIssuer = await base().setAudience('medtrack-session').sign(key);
    const otherAudience = await base()
      .setIssuer('medtrack')
      .setAudience('password-reset')
      .sign(key);
    const noVersion = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('medtrack')
      .setAudience('medtrack-session')
      .setSubject(USER_A)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key);
    const noExpiry = await new SignJWT({ ver: 0 })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('medtrack')
      .setAudience('medtrack-session')
      .setSubject(USER_A)
      .setIssuedAt()
      .sign(key);
    for (const token of [noIssuer, otherAudience, noVersion, noExpiry]) {
      expect(await verifySessionToken(token)).toBeNull();
    }
  });

  it('refuses a tampered token', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 0 });
    const [h, , s] = token.split('.');
    const otherPayload = Buffer.from(
      JSON.stringify({ sub: 'a0000000-0000-4000-8000-000000000002' }),
    ).toString('base64url');
    expect(await verifySessionToken(`${h}.${otherPayload}.${s}`)).toBeNull();
    expect(await verifySessionToken(`${token}x`)).toBeNull();
    expect(await verifySessionToken('not-a-token')).toBeNull();
  });

  it('refuses a token signed with a different secret', async () => {
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(USER_A)
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode('another-secret-another-secret-12345'));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it('refuses an unsigned (alg: none) token', async () => {
    const token = new UnsecuredJWT({}).setSubject(USER_A).encode();
    expect(await verifySessionToken(token)).toBeNull();
  });

  it('refuses a token whose subject is not a uuid', async () => {
    const token = await createSessionToken({
      userId: 'not-a-uuid',
      version: 0,
    });
    expect(await verifySessionToken(token)).toBeNull();
  });

  it('expires after 7 days', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T00:00:00Z'));
    const token = await createSessionToken({ userId: USER_A, version: 0 });
    vi.setSystemTime(new Date('2026-11-07T23:00:00Z'));
    expect(await verifySessionToken(token)).not.toBeNull();
    vi.setSystemTime(new Date('2026-11-08T00:01:00Z'));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it.each([undefined, '', 'too-short'])(
    'fails closed when SESSION_SECRET is %j',
    async (secret) => {
      vi.stubEnv('SESSION_SECRET', secret);
      await expect(
        createSessionToken({ userId: USER_A, version: 0 }),
      ).rejects.toBeInstanceOf(HttpError);
      await expect(verifySessionToken('x.y.z')).rejects.toBeInstanceOf(
        HttpError,
      );
    },
  );
});

describe('session cookie', () => {
  it('has every safety flag', () => {
    const parts = sessionCookie('abc').split('; ');
    expect(parts).toEqual([
      'session=abc',
      'HttpOnly',
      'Secure',
      'SameSite=Lax',
      'Path=/',
      `Max-Age=${SESSION_MAX_AGE}`,
    ]);
    expect(SESSION_MAX_AGE).toBe(604800);
  });

  it('leaves off Secure only when APP_ENV=local', () => {
    vi.stubEnv('APP_ENV', 'local');
    expect(sessionCookie('abc')).not.toContain('Secure');
    vi.stubEnv('APP_ENV', 'development');
    expect(sessionCookie('abc')).toContain('Secure');
  });

  it('clears with the same flags and Max-Age=0', () => {
    const cleared = clearSessionCookie();
    expect(cleared).toMatch(/^session=; /);
    expect(cleared).toContain('HttpOnly');
    expect(cleared).toContain('Max-Age=0');
  });

  it('reads one cookie from the Cookie header', () => {
    const req = new Request('http://x/', {
      headers: { cookie: 'a=1; session=tok.en.x; b=2' },
    });
    expect(readCookie(req, 'session')).toBe('tok.en.x');
    expect(readCookie(req, 'missing')).toBeUndefined();
    expect(readCookie(new Request('http://x/'), 'session')).toBeUndefined();
  });
});
