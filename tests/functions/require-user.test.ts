// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '../../netlify/lib/http.ts';
import { createSessionToken } from '../../netlify/lib/session.ts';
import { TEST_SECRET, testRequireUser } from './auth-helpers.ts';
import { USER_A } from './fake-repos.ts';

// USER_A exists with session version 2.
const versions = new Map([[USER_A, 2]]);
const requireUser = testRequireUser(versions);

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
    const token = await createSessionToken({ userId: USER_A, version: 2 });
    const req = new Request(URL_, { headers: { cookie: `session=${token}` } });
    expect(await requireUser(req)).toBe(USER_A);
  });

  it('401 without a cookie', async () => {
    expect(await statusOf(requireUser(new Request(URL_)))).toBe(401);
  });

  it('401 with a garbage or tampered cookie', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 2 });
    for (const value of ['garbage', `${token}x`, '']) {
      const req = new Request(URL_, {
        headers: { cookie: `session=${value}` },
      });
      expect(await statusOf(requireUser(req))).toBe(401);
    }
  });

  it('403 for a change request from another site, even with a valid cookie', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 2 });
    for (const origin of ['https://evil.example', 'null']) {
      const req = new Request(URL_, {
        method: 'POST',
        headers: { cookie: `session=${token}`, origin },
      });
      expect(await statusOf(requireUser(req))).toBe(403);
    }
  });

  it('allows a change request from the same site', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 2 });
    const req = new Request(URL_, {
      method: 'DELETE',
      headers: {
        cookie: `session=${token}`,
        origin: 'https://medtrack.example',
      },
    });
    expect(await requireUser(req)).toBe(USER_A);
  });

  it('401 for a cookie from before sign-out (older version)', async () => {
    const token = await createSessionToken({ userId: USER_A, version: 1 });
    const req = new Request(URL_, { headers: { cookie: `session=${token}` } });
    expect(await statusOf(requireUser(req))).toBe(401);
  });

  it('401 when the user has been deleted', async () => {
    const token = await createSessionToken({
      userId: 'a0000000-0000-4000-8000-000000000009',
      version: 0,
    });
    const req = new Request(URL_, { headers: { cookie: `session=${token}` } });
    expect(await statusOf(requireUser(req))).toBe(401);
  });
});
