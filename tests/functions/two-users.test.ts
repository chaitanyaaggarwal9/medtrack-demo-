// @vitest-environment node
//
// The access-control test for sign-in: TWO signed-in users, the REAL
// requireUser and REAL signed session cookies. User A must never read,
// change or delete user B's data, even when A knows B's ids.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDoseLogsHandler,
  createMedicinesHandler,
} from '../../netlify/lib/handlers.ts';
import { cookieFor, TEST_SECRET, testRequireUser } from './auth-helpers.ts';
import {
  createFakeRepos,
  LOG_B,
  MED_A,
  MED_B,
  readBody,
  USER_A,
  USER_B,
} from './fake-repos.ts';

const ORIGIN = 'https://medtrack.example';

/** The ids in a list response. */
const idsOf = async (res: Response) =>
  ((await res.json()) as { id: string }[]).map((row) => row.id);

beforeEach(() => vi.stubEnv('SESSION_SECRET', TEST_SECRET));
afterEach(() => vi.unstubAllEnvs());

function setup() {
  const fake = createFakeRepos();
  // Both users exist and are signed in (session version 0).
  const requireUser = testRequireUser(
    new Map([
      [USER_A, 0],
      [USER_B, 0],
    ]),
  );
  const medicines = createMedicinesHandler({
    getUserId: requireUser,
    repo: fake.medicineRepo,
  });
  const doseLogs = createDoseLogsHandler({
    getUserId: requireUser,
    repo: fake.doseLogRepo,
  });
  const send = (
    handler: (req: Request) => Promise<Response>,
    cookie: string | null,
    method: string,
    path: string,
    body?: unknown,
  ) =>
    handler(
      new Request(`${ORIGIN}${path}`, {
        method,
        headers: {
          ...(cookie ? { cookie } : {}),
          ...(method === 'GET' ? {} : { origin: ORIGIN }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
  return { fake, medicines, doseLogs, send };
}

describe('two signed-in users', () => {
  it('each user lists only their own medicines', async () => {
    const { medicines, send } = setup();
    const a = await idsOf(
      await send(medicines, await cookieFor(USER_A), 'GET', '/api/medicines'),
    );
    const b = await idsOf(
      await send(medicines, await cookieFor(USER_B), 'GET', '/api/medicines'),
    );
    expect(a).toEqual([MED_A]);
    expect(b).toEqual([MED_B]);
  });

  it("A cannot read, change or delete B's medicine: 404, B's data unchanged", async () => {
    const { medicines, send } = setup();
    const asA = await cookieFor(USER_A);
    const path = `/api/medicines/${MED_B}`;

    expect((await send(medicines, asA, 'GET', path)).status).toBe(404);
    expect(
      (await send(medicines, asA, 'PATCH', path, { name: 'Hacked' })).status,
    ).toBe(404);
    expect((await send(medicines, asA, 'DELETE', path)).status).toBe(404);

    const asB = await cookieFor(USER_B);
    const res = await send(medicines, asB, 'GET', path);
    expect(res.status).toBe(200);
    expect((await readBody(res)).name).toBe('Medicine E');
  });

  it("A cannot see, tick or undo B's doses", async () => {
    const { doseLogs, send } = setup();
    const asA = await cookieFor(USER_A);

    const list = await send(
      doseLogs,
      asA,
      'GET',
      '/api/dose-logs?date=2026-11-21',
    );
    expect(await readBody(list)).toEqual([]);

    const tick = await send(doseLogs, asA, 'POST', '/api/dose-logs', {
      medicineId: MED_B,
      doseDate: '2026-11-22',
      scheduledTime: '07:30',
    });
    expect(tick.status).toBe(404);

    expect(
      (await send(doseLogs, asA, 'DELETE', `/api/dose-logs/${LOG_B}`)).status,
    ).toBe(404);

    // B still has their tick.
    const asB = await cookieFor(USER_B);
    const bList = await idsOf(
      await send(doseLogs, asB, 'GET', '/api/dose-logs?date=2026-11-21'),
    );
    expect(bList).toEqual([LOG_B]);
  });

  it('signed out: every route is 401 and nothing changes', async () => {
    const { medicines, doseLogs, send } = setup();
    const calls: [typeof medicines, string, string, unknown?][] = [
      [medicines, 'GET', '/api/medicines'],
      [
        medicines,
        'POST',
        '/api/medicines',
        { name: 'X', doseText: '1', times: ['08:00'] },
      ],
      [medicines, 'GET', `/api/medicines/${MED_A}`],
      [medicines, 'PATCH', `/api/medicines/${MED_A}`, { name: 'X' }],
      [medicines, 'DELETE', `/api/medicines/${MED_A}`],
      [doseLogs, 'GET', '/api/dose-logs?date=2026-11-21'],
      [
        doseLogs,
        'POST',
        '/api/dose-logs',
        { medicineId: MED_A, doseDate: '2026-11-21', scheduledTime: '08:00' },
      ],
      [doseLogs, 'DELETE', `/api/dose-logs/${LOG_B}`],
    ];
    for (const [handler, method, path, body] of calls) {
      const res = await send(handler, null, method, path, body);
      expect(res.status, `${method} ${path}`).toBe(401);
    }
    const a = await idsOf(
      await send(medicines, await cookieFor(USER_A), 'GET', '/api/medicines'),
    );
    expect(a).toEqual([MED_A]);
  });

  it('a forged cookie for B (wrong secret) does not work', async () => {
    const { medicines, send } = setup();
    vi.stubEnv('SESSION_SECRET', 'an-attackers-guess-of-the-secret-12345');
    const forged = await cookieFor(USER_B);
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    const res = await send(medicines, forged, 'GET', `/api/medicines/${MED_B}`);
    expect(res.status).toBe(401);
  });
});
