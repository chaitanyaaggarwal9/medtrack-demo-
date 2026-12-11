import { jwtVerify, SignJWT } from 'jose';
import { idSchema } from '../../src/lib/validation.ts';
import { HttpError } from './http.ts';

/**
 * The signed session: a short JWT holding only the user's id and session
 * version, signed with SESSION_SECRET (HS256) and stored in an HttpOnly
 * cookie. No email, no health data.
 */

export const SESSION_COOKIE = 'session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, in seconds
const ALG = 'HS256';
// Marks the token as OUR session, so a token signed for anything else is
// refused even if it used the same secret.
const ISSUER = 'medtrack';
const AUDIENCE = 'medtrack-session';

export type Session = { userId: string; version: number };
const MIN_SECRET_LENGTH = 32;

/** The signing key. Fails closed: no secret (or a short one) = 500. */
function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new HttpError(
      500,
      'The app is not set up yet. Please try again later.',
    );
  }
  return new TextEncoder().encode(secret);
}

const isLocal = () => process.env.APP_ENV === 'local';

export async function createSessionToken({
  userId,
  version,
}: Session): Promise<string> {
  return new SignJWT({ ver: version })
    .setProtectedHeader({ alg: ALG })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

/** The session, or null if the token is tampered with, expired or odd. */
export async function verifySessionToken(
  token: string,
): Promise<Session | null> {
  const key = secretKey(); // outside the try: a missing secret is a 500
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: [ALG],
      issuer: ISSUER,
      audience: AUDIENCE,
      requiredClaims: ['exp', 'iat', 'sub'],
    });
    const id = idSchema.safeParse(payload.sub);
    const version = payload.ver;
    if (!id.success || !Number.isSafeInteger(version) || Number(version) < 0) {
      return null;
    }
    return { userId: id.data, version: Number(version) };
  } catch {
    return null;
  }
}

function cookie(value: string, maxAge: number): string {
  return [
    `${SESSION_COOKIE}=${value}`,
    'HttpOnly', // page JavaScript cannot read it (an XSS bug cannot steal it)
    ...(isLocal() ? [] : ['Secure']), // HTTPS only, except http://localhost
    'SameSite=Lax', // not sent on cross-site POST/PATCH/DELETE (CSRF)
    'Path=/', // sent to every path, including /api/*
    `Max-Age=${maxAge}`, // the browser drops it after 7 days
  ].join('; ');
}

export const sessionCookie = (token: string) => cookie(token, SESSION_MAX_AGE);
export const clearSessionCookie = () => cookie('', 0);

/** Reads one cookie's value from the Cookie header. */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie');
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}
