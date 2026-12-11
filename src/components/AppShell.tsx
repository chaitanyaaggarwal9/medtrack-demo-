import { Menu, X } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../lib/auth-context.ts';
import Disclaimer from './Disclaimer.tsx';
import { LogoMark } from './Logo.tsx';
import { ErrorAlert } from './ui/Alert.tsx';
import { cx, focusRing } from './ui/cx.ts';

export const APP_NAME = 'MedTrack';

const NAV = [
  { to: '/app', label: 'Today', end: true },
  { to: '/app/medicines', label: 'My medicines', end: false },
  { to: '/about', label: 'About', end: true },
] as const;

const widths = {
  /** Forms and lists: about 70 characters per line. */
  narrow: 'max-w-2xl',
  /** Home page. */
  wide: 'max-w-5xl',
} as const;

type AppShellProps = {
  children: ReactNode;
  /** Page name for the browser tab, e.g. "My medicines". Empty = home. */
  title?: string;
  width?: keyof typeof widths;
};

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cx(
    'inline-flex min-h-11 items-center rounded-control px-3 font-semibold',
    'transition-colors duration-(--duration-quick)',
    isActive
      ? 'text-ink underline decoration-accent decoration-2 underline-offset-8'
      : 'text-quiet hover:text-ink',
    focusRing,
  );
}

/** Skip link, header with navigation, main area and footer for every page. */
export default function AppShell({
  children,
  title,
  width = 'narrow',
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const { pathname } = useLocation();
  const auth = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  async function signOut() {
    if (!auth) return;
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      await auth.signOut(); // also goes to the home page
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  // Close the phone menu when the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  // Escape closes the phone menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const container = cx('mx-auto w-full px-4 sm:px-6', widths[width]);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      {/* React 19 moves <title> into <head>. */}
      <title>{title ? `${title} | ${APP_NAME}` : APP_NAME}</title>

      <a
        href="#main"
        className={cx(
          'sr-only rounded-control bg-accent px-4 py-3 font-semibold text-on-accent',
          'focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50',
          focusRing,
        )}
      >
        Skip to main content
      </a>

      <header className="border-b border-hairline bg-paper">
        <div
          className={cx(
            'mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 sm:px-6',
          )}
        >
          <Link
            to="/"
            className={cx(
              'inline-flex min-h-11 items-center gap-2.5 rounded-control text-xl font-bold text-ink',
              focusRing,
            )}
          >
            <LogoMark className="size-8" />
            {APP_NAME}
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
            className={cx(
              'inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold text-ink hover:bg-surface md:hidden',
              focusRing,
            )}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
            Menu
          </button>

          <nav
            id={menuId}
            aria-label="Main"
            className={cx(
              'w-full md:block md:w-auto',
              menuOpen ? 'block' : 'hidden',
            )}
          >
            <ul className="flex flex-col gap-1 py-2 md:flex-row md:py-0">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={navLinkClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
              {auth?.status === 'signedIn' && (
                <li className="flex flex-wrap items-center gap-x-3 md:ml-4 md:border-l md:border-hairline md:pl-4">
                  <span
                    className="max-w-48 truncate text-quiet"
                    title={auth.email}
                  >
                    <span className="sr-only">Signed in as </span>
                    <span>{auth.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    disabled={signingOut}
                    className={cx(
                      'inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-quiet hover:text-ink disabled:cursor-not-allowed',
                      focusRing,
                    )}
                  >
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {signOutFailed && (
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6">
          <ErrorAlert>
            We could not sign you out. Check your connection and try again.
          </ErrorAlert>
        </div>
      )}

      <main
        id="main"
        tabIndex={-1}
        className={cx(container, 'flex-1 py-10 focus:outline-none sm:py-16')}
      >
        {children}
      </main>

      <Disclaimer />
    </div>
  );
}
