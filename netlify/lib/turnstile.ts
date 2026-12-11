import { HttpError } from './http.ts';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 5000;

const NOT_SET_UP = 'The app is not set up yet. Please try again later.';

/**
 * The hostname a token must have been solved on: this site's own, from
 * APP_URL. Locally (APP_ENV=local, Cloudflare test keys) there is none.
 */
function expectedHostname(): string | null {
  if (process.env.APP_ENV === 'local') return null;
  try {
    return new URL(process.env.APP_URL ?? '').hostname;
  } catch {
    throw new HttpError(500, NOT_SET_UP);
  }
}

/**
 * Asks Cloudflare whether the Turnstile token from the login page is real
 * and was solved on THIS site. Fails closed: no secret or APP_URL = 500;
 * a network error or timeout = not human. Locally, the Cloudflare test
 * secret in .env.example always passes.
 */
export async function verifyTurnstile(
  token: string,
  ip?: string,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) throw new HttpError(500, NOT_SET_UP);
  const hostname = expectedHostname();
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      success?: unknown;
      hostname?: unknown;
    };
    if (data.success !== true) return false;
    return hostname === null || data.hostname === hostname;
  } catch {
    return false;
  }
}
