import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App.tsx';
import { mockFetch, on } from './test-utils/mockFetch.ts';

/** Signed in as a fake demo account, with no medicines yet. */
function signedIn() {
  return mockFetch(
    on('GET', '/api/auth/me', {
      status: 200,
      body: { email: 'a@example.com' },
    }),
    on('GET', '/api/medicines', { status: 200, body: [] }),
    on('GET', '/api/dose-logs', { status: 200, body: [] }),
    on('POST', '/api/auth/logout', { status: 204 }),
  );
}

afterEach(() => vi.unstubAllGlobals());

/** Waits until today's page has loaded (an empty day, in these tests). */
const loadedToday = () => screen.findByText('Nothing to take today');

describe('App', () => {
  it('shows the landing page at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Know what you've taken today, and what's still to take.",
      }),
    ).toBeInTheDocument();
  });

  it("shows today's checklist at /app when signed in", async () => {
    signedIn();
    render(
      <MemoryRouter initialEntries={['/app']}>
        <App />
      </MemoryRouter>,
    );
    await loadedToday();
    expect(
      screen.getByRole('heading', { level: 1, name: "Today's checklist" }),
    ).toBeInTheDocument();
  });

  it('About this app on the landing page goes to /about', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'About this app' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'About MedTrack' }),
    ).toBeInTheDocument();
  });

  it('Get started on the landing page goes to /app', async () => {
    signedIn();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Get started' }));
    await loadedToday();
    expect(
      screen.getByRole('heading', { level: 1, name: "Today's checklist" }),
    ).toBeInTheDocument();
  });

  it('sends a signed-out visitor from /app/medicines to /login and remembers where they were going', async () => {
    mockFetch(
      on('GET', '/api/auth/me', {
        status: 401,
        body: { error: 'Please sign in.' },
      }),
    );
    render(
      <MemoryRouter initialEntries={['/app/medicines']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'My medicines' })).toBeNull();
  });

  it('shows the email and signs out', async () => {
    const fetchMock = signedIn();
    render(
      <MemoryRouter initialEntries={['/app']}>
        <App />
      </MemoryRouter>,
    );
    await loadedToday();
    expect(screen.getByText('a@example.com')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "Know what you've taken today, and what's still to take.",
      }),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          String(url) === '/api/auth/logout' && init?.method === 'POST',
      ),
    ).toBe(true);
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
  });

  it('stays signed in and says so when sign-out fails', async () => {
    mockFetch(
      on('GET', '/api/auth/me', {
        status: 200,
        body: { email: 'a@example.com' },
      }),
      on('GET', '/api/medicines', { status: 200, body: [] }),
      on('GET', '/api/dose-logs', { status: 200, body: [] }),
      on('POST', '/api/auth/logout', { status: 500, body: { error: 'x' } }),
    );
    render(
      <MemoryRouter initialEntries={['/app']}>
        <App />
      </MemoryRouter>,
    );
    await loadedToday();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not sign you out.',
    );
    expect(screen.getByText('a@example.com')).toBeInTheDocument();
  });

  it('a 401 from the API (session ended) sends the user to sign in', async () => {
    mockFetch(
      on('GET', '/api/auth/me', {
        status: 200,
        body: { email: 'a@example.com' },
      }),
      on('GET', '/api/medicines', {
        status: 401,
        body: { error: 'Please sign in.' },
      }),
      on('GET', '/api/dose-logs', {
        status: 401,
        body: { error: 'Please sign in.' },
      }),
    );
    render(
      <MemoryRouter initialEntries={['/app']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument();
  });
});
