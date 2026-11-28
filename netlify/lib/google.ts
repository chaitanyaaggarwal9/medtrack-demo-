import { OAuth2Client } from 'google-auth-library';
import { HttpError } from './http.ts';

export type GoogleUser = { sub: string; email: string };

let client: OAuth2Client | undefined;

/**
 * Checks a Google ID token on the server with Google's official library:
 * signature (Google's public keys), issuer, expiry and audience (must be
 * OUR client id). Returns the stable Google account id ("sub") and email,
 * or null if the token is not valid. Missing GOOGLE_CLIENT_ID = 500.
 */
export async function verifyGoogleIdToken(
  idToken: string,
): Promise<GoogleUser | null> {
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) {
    throw new HttpError(
      500,
      'The app is not set up yet. Please try again later.',
    );
  }
  client ??= new OAuth2Client();
  try {
    const ticket = await client.verifyIdToken({ idToken, audience });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return null;
    }
    return { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}
