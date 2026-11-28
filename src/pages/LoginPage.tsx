import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import AppShell from '../components/AppShell.tsx';
import { ErrorAlert } from '../components/ui/Alert.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Panel } from '../components/ui/Panel.tsx';
import { api, ApiError } from '../lib/api.ts';
import { safeNext, useAuth } from '../lib/auth-context.ts';
import {
  GOOGLE_SCRIPT,
  loadScript,
  TURNSTILE_SCRIPT,
} from '../lib/sign-in-scripts.ts';

const NOT_SET_UP =
  'Sign-in is not set up on this copy of the app yet. Please try again later.';
const LOAD_FAILED =
  'The sign-in buttons could not load. Check your connection, turn off any blocker for this page, then reload.';

/**
 * /login: first the Turnstile check, then "Sign in with Google". The
 * server checks both tokens before it sets the session cookie.
 */
export default function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  // Public keys, built into the page (not secrets).
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as
    string | undefined;
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as
    string | undefined;

  const turnstileBox = useRef<HTMLDivElement>(null);
  const googleBox = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const errorRef = useRef<HTMLDivElement>(null);

  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    googleClientId && turnstileSiteKey ? null : NOT_SET_UP,
  );
  const [busy, setBusy] = useState(false);

  const signedIn = auth?.status === 'signedIn';
  const ready = Boolean(googleClientId && turnstileSiteKey) && !signedIn;

  // Move focus to a new error so screen reader and keyboard users hear it.
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  // 1. Turnstile: proves a person is here. Its token is used once.
  useEffect(() => {
    if (!ready || !turnstileSiteKey) return;
    let cancelled = false;
    loadScript(TURNSTILE_SCRIPT)
      .then(() => {
        const box = turnstileBox.current;
        if (cancelled || !box || !window.turnstile) return;
        widgetId.current = window.turnstile.render(box, {
          sitekey: turnstileSiteKey,
          theme: 'auto',
          language: 'en',
          callback: (token) => setTurnstileToken(token),
          'expired-callback': () => setTurnstileToken(null),
          'error-callback': () => setTurnstileToken(null),
        });
      })
      .catch(() => {
        if (!cancelled) setError(LOAD_FAILED);
      });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [ready, turnstileSiteKey]);

  // 2. Google button, shown once the Turnstile check has passed.
  // Google's callback reads the latest token through a ref.
  const tokenRef = useRef<string | null>(null);
  useEffect(() => {
    tokenRef.current = turnstileToken;
  }, [turnstileToken]);
  const hasToken = turnstileToken !== null;
  const markSignedIn = auth?.signedIn;

  useEffect(() => {
    if (!ready || !hasToken || !googleClientId) return;
    let cancelled = false;
    loadScript(GOOGLE_SCRIPT)
      .then(() => {
        const box = googleBox.current;
        if (cancelled || !box || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          callback: ({ credential }) => {
            const token = tokenRef.current;
            if (!credential || !token) {
              setError('Google sign-in did not finish. Please try again.');
              return;
            }
            setBusy(true);
            setError(null);
            api
              .signIn(credential, token)
              .then(({ email }) => {
                markSignedIn?.(email);
                navigate(next, { replace: true });
              })
              .catch((err: unknown) => {
                setError(
                  err instanceof ApiError
                    ? err.message
                    : 'Sign-in failed. Please try again.',
                );
                // A Turnstile token works once: get a fresh one.
                setTurnstileToken(null);
                window.turnstile?.reset(widgetId.current);
              })
              .finally(() => setBusy(false));
          },
        });
        box.replaceChildren();
        window.google.accounts.id.renderButton(box, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
        });
      })
      .catch(() => {
        if (!cancelled) setError(LOAD_FAILED);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, hasToken, googleClientId, markSignedIn, navigate, next]);

  if (signedIn) return <Navigate to={next} replace />;

  return (
    <AppShell title="Sign in">
      <PageHeader
        title="Sign in"
        description="Sign in with your Google account to see your medicines and today's checklist. Only you can see what you add."
      />

      <Panel className="mt-8 space-y-6">
        {error && (
          <div ref={errorRef} tabIndex={-1} className="focus:outline-none">
            <ErrorAlert>{error}</ErrorAlert>
          </div>
        )}

        {ready && (
          <>
            <section aria-labelledby="step-check">
              <h2 id="step-check" className="text-xl font-bold">
                Step 1: Show you are a person
              </h2>
              <div ref={turnstileBox} className="mt-3 min-h-16" />
              {hasToken && (
                <p className="mt-2 text-quiet" role="status">
                  Check complete.
                </p>
              )}
            </section>

            <section aria-labelledby="step-google">
              <h2 id="step-google" className="text-xl font-bold">
                Step 2: Sign in with Google
              </h2>
              {hasToken ? (
                <div ref={googleBox} className="mt-3 min-h-11" />
              ) : (
                <p className="mt-2 text-quiet">
                  The Google button appears after step 1.
                </p>
              )}
              {busy && (
                <p className="mt-2" role="status">
                  Signing you in…
                </p>
              )}
            </section>
          </>
        )}
      </Panel>

      <p className="mt-6 max-w-prose text-quiet">
        This is a student learning project. Do not enter real medicine or health
        details. We only keep your Google account id and email.
      </p>
    </AppShell>
  );
}
