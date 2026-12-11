import { createRequireUser } from './auth.ts';
import { getDb } from './db.ts';
import { createUserRepo } from './repo.ts';

/** requireUser wired to the real users table. Used by every function. */
export const requireUser = createRequireUser((userId) =>
  createUserRepo(getDb).getSessionVersion(userId),
);
