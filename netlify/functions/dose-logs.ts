import type { Config } from '@netlify/functions';
import { requireUser } from '../lib/require-user.ts';
import { getDb } from '../lib/db.ts';
import { createDoseLogsHandler } from '../lib/handlers.ts';
import { createDoseLogRepo, createMedicineRepo } from '../lib/repo.ts';

// GET /api/dose-logs?date=YYYY-MM-DD, POST /api/dose-logs (tick),
// DELETE /api/dose-logs/:id (undo). Only the signed-in user's ticks
// (401 if signed out).
const handler = createDoseLogsHandler({
  getUserId: requireUser,
  repo: createDoseLogRepo(getDb, createMedicineRepo(getDb)),
});

export default (req: Request) => handler(req);

export const config: Config = {
  path: ['/api/dose-logs', '/api/dose-logs/:id'],
};
