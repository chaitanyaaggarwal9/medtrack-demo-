import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from '../App.tsx';
import AppShell from './AppShell.tsx';

function renderShell(path = '/app/medicines', title?: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell title={title}>
        <h1>Page</h1>
      </AppShell>
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  it('has a skip link that points at the main area', () => {
    renderShell();
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    // The skip link is the first thing a keyboard user reaches.
    expect(document.body.querySelector('a')).toBe(skip);
  });

  it('shows the app name as a home link and the main navigation', () => {
    renderShell();
    expect(screen.getByRole('link', { name: 'MedTrack' })).toHaveAttribute(
      'href',
      '/',
    );
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Today', 'My medicines', 'About']);
  });

  it('marks only the current page in the navigation', () => {
    renderShell('/app/medicines');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(nav).getByRole('link', { name: 'My medicines' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      within(nav).getByRole('link', { name: 'Today' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('the phone menu button opens and closes the menu, Escape closes it', () => {
    renderShell();
    const button = screen.getByRole('button', { name: 'Menu' });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', nav.id);
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the phone menu after choosing a page', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <App />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const nav = screen.getByRole('navigation', { name: 'Main' });
    fireEvent.click(within(nav).getByRole('link', { name: 'Today' }));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('sets the browser tab title', () => {
    renderShell('/app/medicines', 'My medicines');
    expect(document.title).toBe('My medicines | MedTrack');
  });

  it('uses just the app name as the title on the home page', () => {
    renderShell('/');
    expect(document.title).toBe('MedTrack');
  });

  it('footer shows the disclaimer and a link to About', () => {
    renderShell();
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'For education only. Not medical advice. In an emergency, call your local emergency number.',
    );
    expect(
      within(footer).getByRole('link', { name: 'About this project' }),
    ).toHaveAttribute('href', '/about');
  });
});

describe('Not found page', () => {
  it('shows a helpful 404 for an unknown address', () => {
    render(
      <MemoryRouter initialEntries={['/no-such-page']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: "Open today's checklist" }),
    ).toHaveAttribute('href', '/app');
    expect(
      screen.getByRole('link', { name: 'Go to the home page' }),
    ).toHaveAttribute('href', '/');
    expect(document.title).toBe('Page not found | MedTrack');
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      /not medical advice/i,
    );
  });
});
