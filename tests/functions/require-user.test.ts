// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requireUser } from '../../netlify/lib/auth.ts';
import { HttpError } from '../../netlify/lib/http.ts';
import { createSessionToken } from '../../netlify/lib/session.ts';
import { USER_A } from './fake-repos.ts';
import { TEST_SECRET } from './auth-helpers.ts';

beforeEach(() => vi.stubEnv('SESSION_SECRET', TEST_SECRET));
afterEach(() => vi.unstubAllEnvs());

const URL_ = 'https://medtrack.example/api/medicines';

async function statusOf(promise: Promise<unknown>): Promise<number | 'ok'> {
  try {
    await promise;
    return 'ok';
  } catch (e) {
    if (e instanceof HttpError) return e.status;
    throw e;
  }
}

describe('requireUser', () => {
  it('returns the user id from a valid session cookie', async () => {
    const token = await createSessionToken(USER_A);
    const req = new Request(URL_, { headers: { cookie: `session=${token}` } });
    expect(await requireUser(req)).toBe(USER_A);
  });

  it('401 without a cookie', async () => {
    expect(await statusOf(requireUser(new Request(URL_)))).toBe(401);
  });

  it('401 with a garbage or tampered cookie', async () => {
    const token = await createSessionToken(USER_A);
    for (const value of ['garbage', `${token}x`, '']) {
      const req = new Request(URL_, {
        headers: { cookie: `session=${value}` },
      });
      expect(await statusOf(requireUser(req))).toBe(401);
    }
  });

  it('403 for a change request from another site, even with a valid cookie', async () => {
    const token = await createSessionToken(USER_A);
    for (const origin of ['https://evil.example', 'null']) {
      const req = new Request(URL_, {
        method: 'POST',
        headers: { cookie: `session=${token}`, origin },
      });
      expect(await statusOf(requireUser(req))).toBe(403);
    }
  });

  it('allows a change request from the same site', async () => {
    const token = await createSessionToken(USER_A);
    const req = new Request(URL_, {
      method: 'DELETE',
      headers: {
        cookie: `session=${token}`,
        origin: 'https://medtrack.example',
      },
    });
    expect(await requireUser(req)).toBe(USER_A);
  });
});
