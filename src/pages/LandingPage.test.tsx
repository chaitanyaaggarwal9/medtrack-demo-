import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import LandingPage from './LandingPage.tsx';

function renderHome() {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  it('renders the headline as the one h1', () => {
    renderHome();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Know what you've taken today, and what's still to take.",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('has one main call to action to the checklist', () => {
    renderHome();
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute(
      'href',
      '/app',
    );
  });

  it('says plainly what the app never does', () => {
    renderHome();
    const never = screen
      .getByRole('heading', { name: 'It never does' })
      .closest('div') as HTMLElement;
    expect(
      within(never).getByText(/Suggest, calculate or check a dose/),
    ).toBeInTheDocument();
    expect(within(never).getByText(/give medical advice/)).toBeInTheDocument();
  });

  it('the example day is hidden from screen readers but described in words', () => {
    renderHome();
    const figure = screen.getByRole('figure');
    expect(figure).toHaveAccessibleName(/example day with made-up medicines/i);
    // The fake rows are decoration: no fake checkboxes or buttons.
    expect(within(figure).queryByRole('checkbox')).toBeNull();
    expect(within(figure).queryByText('Medicine B')).toBeInTheDocument();
    expect(
      within(figure).getByText('Medicine B').closest('[aria-hidden="true"]'),
    ).not.toBeNull();
  });

  it('does not advertise features that are not built yet', () => {
    renderHome();
    expect(screen.queryByText(/weekly view/i)).toBeNull();
    expect(screen.queryByText(/overdue/i)).toBeNull();
  });
});
