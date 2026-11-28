import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import AuthProvider from '../components/AuthProvider.tsx';
import { safeNext } from '../lib/auth-context.ts';
import type { GoogleIdentity, Turnstile } from '../lib/sign-in-scripts.ts';
import { mockFetch, on, sentBody } from '../test-utils/mockFetch.ts';
import LoginPage from './LoginPage.tsx';

// The real scripts come from Google and Cloudflare; tests use fakes.
vi.mock('../lib/sign-in-scripts.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadScript: vi.fn(async () => {}),
}));

type Fakes = {
  passTurnstile: (token: string) => void;
  googleSignsIn: (credential: string) => void;
  turnstile: Turnstile;
};

function installFakes(): Fakes {
  let turnstileCallback: (token: string) => void = () => {};
  let googleCallback: (r: { credential?: string }) => void = () => {};
  const turnstile: Turnstile = {
    render: vi.fn((_, options) => {
      turnstileCallback = options.callback;
      return 'widget-1';
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  const google: GoogleIdentity = {
    accounts: {
      id: {
        initialize: vi.fn((options) => {
          googleCallback = options.callback;
        }),
        renderButton: vi.fn((parent: HTMLElement) => {
          parent.textContent = 'Sign in with Google';
        }),
      },
    },
  };
  window.turnstile = turnstile;
  window.google = google;
  return {
    turnstile,
    passTurnstile: (token) => act(() => turnstileCallback(token)),
    googleSignsIn: (credential) => act(() => googleCallback({ credential })),
  };
}

function renderLogin(path = '/login?next=%2Fapp%2Fmedicines') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app" element={<h1>Today page</h1>} />
          <Route path="/app/medicines" element={<h1>Medicines page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

const signedOut = on('GET', '/api/auth/me', {
  status: 401,
  body: { error: 'Please sign in.' },
});

beforeEach(() => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-123.apps.googleusercontent.com');
  vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete window.google;
  delete window.turnstile;
});

describe('LoginPage', () => {
  it('shows the Google button only after the Turnstile check passes', async () => {
    mockFetch(signedOut);
    const fakes = installFakes();
    renderLogin();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(fakes.turnstile.render).toHaveBeenCalled());
    expect(
      screen.getByText('The Google button appears after step 1.'),
    ).toBeInTheDocument();
    expect(window.google?.accounts.id.initialize).not.toHaveBeenCalled();

    fakes.passTurnstile('ts-token');
    expect(await screen.findByText('Sign in with Google')).toBeInTheDocument();
    expect(window.google?.accounts.id.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: 'client-123.apps.googleusercontent.com',
      }),
    );
  });

  it('sends both tokens and goes to the page the user wanted', async () => {
    const fetchMock = mockFetch(
      signedOut,
      on('POST', '/api/auth/google', {
        status: 200,
        body: { email: 'a@example.com' },
      }),
    );
    const fakes = installFakes();
    renderLogin();
    await waitFor(() => expect(fakes.turnstile.render).toHaveBeenCalled());
    fakes.passTurnstile('ts-token');
    await screen.findByText('Sign in with Google');

    fakes.googleSignsIn('google-id-token');

    expect(
      await screen.findByRole('heading', { name: 'Medicines page' }),
    ).toBeInTheDocument();
    const call = fetchMock.mock.calls.findIndex(
      ([url]) => String(url) === '/api/auth/google',
    );
    expect(sentBody(fetchMock, call)).toEqual({
      credential: 'google-id-token',
      turnstileToken: 'ts-token',
    });
  });

  it('shows the server error, moves focus to it and asks for a fresh check', async () => {
    mockFetch(
      signedOut,
      on('POST', '/api/auth/google', {
        status: 401,
        body: { error: 'Google sign-in failed. Please try again.' },
      }),
    );
    const fakes = installFakes();
    renderLogin();
    await waitFor(() => expect(fakes.turnstile.render).toHaveBeenCalled());
    fakes.passTurnstile('ts-token');
    await screen.findByText('Sign in with Google');

    fakes.googleSignsIn('bad-token');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Google sign-in failed. Please try again.');
    await waitFor(() => expect(alert.parentElement).toHaveFocus());
    expect(fakes.turnstile.reset).toHaveBeenCalledWith('widget-1');
    expect(
      screen.getByText('The Google button appears after step 1.'),
    ).toBeInTheDocument();
  });

  it('says sign-in is not set up when the public keys are missing', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    mockFetch(signedOut);
    installFakes();
    renderLogin();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign-in is not set up',
    );
    expect(window.turnstile?.render).not.toHaveBeenCalled();
  });

  it('already signed in: goes straight on', async () => {
    mockFetch(
      on('GET', '/api/auth/me', {
        status: 200,
        body: { email: 'a@example.com' },
      }),
    );
    installFakes();
    renderLogin('/login');
    expect(
      await screen.findByRole('heading', { name: 'Today page' }),
    ).toBeInTheDocument();
  });
});

describe('safeNext', () => {
  it.each([
    ['/app', '/app'],
    ['/app/medicines', '/app/medicines'],
    ['/app/medicines/123/edit?x=1', '/app/medicines/123/edit?x=1'],
    [null, '/app'],
    ['', '/app'],
    ['https://evil.example', '/app'],
    ['//evil.example', '/app'],
    ['/appevil', '/app'],
    ['/app\\..\\evil', '/app'],
    ['/about', '/app'],
  ])('%j -> %j', (next, expected) => {
    expect(safeNext(next)).toBe(expected);
  });
});
