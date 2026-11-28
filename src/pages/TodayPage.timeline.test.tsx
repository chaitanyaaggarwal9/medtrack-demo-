import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { doseKey, type Medicine } from '../lib/doses.ts';
import TodayPage, { type Ticks } from './TodayPage.tsx';

const medicines: Medicine[] = [
  { id: 'a', name: 'Medicine A', dose: '5 ml', times: ['08:00'] },
  { id: 'b', name: 'Medicine B', dose: '2 capsules', times: ['13:00'] },
  { id: 'd', name: 'Medicine D', dose: '1 tablet', times: ['08:00', '20:00'] },
];
const DAY = '2026-11-21';

function renderPage(initialTicks?: Ticks) {
  render(
    <MemoryRouter>
      <TodayPage medicines={medicines} initialTicks={initialTicks} />
    </MemoryRouter>,
  );
}

const list = () => screen.getByRole('list', { name: 'Doses in time order' });

/** The order of part headings, dose times and the now line, top to bottom. */
function timeline() {
  return Array.from(list().children).map((li) => {
    if (li.getAttribute('data-testid') === 'now-line') return 'now';
    const h2 = li.querySelector('h2');
    if (h2) return h2.textContent;
    return li.querySelector('time')?.textContent;
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(2026, 10, 21, 14, 10, 30));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('TodayPage timeline', () => {
  it('groups doses into parts of the day, with the now line in time order', () => {
    renderPage();
    expect(timeline()).toEqual([
      'Morning',
      '08:00',
      '08:00',
      'Afternoon',
      '13:00',
      'now',
      'Evening',
      '20:00',
    ]);
    expect(screen.getByTestId('now-line')).toHaveTextContent('Now 14:10');
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['Morning', 'Afternoon', 'Evening']);
  });

  it('the now line moves when the minute changes, and can sit after the last dose', () => {
    vi.setSystemTime(new Date(2026, 10, 21, 19, 59, 30));
    renderPage();
    expect(timeline().indexOf('now')).toBe(timeline().indexOf('Evening') - 1);
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByTestId('now-line')).toHaveTextContent('Now 20:00');
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByTestId('now-line')).toHaveTextContent('Now 20:01');
    expect(timeline().at(-1)).toBe('now');
  });

  it('a part that was already done when the page opened starts folded', () => {
    renderPage({
      day: DAY,
      takenAt: new Map([
        [doseKey('a', '08:00'), '08:05'],
        [doseKey('d', '08:00'), '08:06'],
      ]),
    });
    expect(
      screen.getByRole('heading', { name: 'Morning: all 2 taken' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Medicine A/ })).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(
      '2 of 4 doses still to take.',
    );

    const show = screen.getByRole('button', { name: 'Show doses for morning' });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(show);

    const hide = screen.getByRole('button', { name: 'Hide doses for morning' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    expect(hide).toBe(show); // same button, so focus stays put
    expect(
      screen.getByRole('button', { name: 'Undo tick for Medicine A at 08:00' }),
    ).toBeInTheDocument();

    fireEvent.click(hide);
    expect(screen.queryByRole('checkbox', { name: /Medicine A/ })).toBeNull();
  });

  it('a part finished while you are on the page stays open, so Undo stays reachable', () => {
    renderPage();
    fireEvent.click(
      screen.getByRole('checkbox', { name: /13:00.*Medicine B/ }),
    );
    expect(
      screen.getByRole('button', { name: 'Undo tick for Medicine B at 13:00' }),
    ).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: /doses for afternoon/ }),
    ).toBeNull();
    expect(
      screen.getByRole('heading', { name: 'Afternoon' }),
    ).toBeInTheDocument();
  });

  it('shows the date and the decorative pieces never add list items', () => {
    renderPage();
    expect(screen.getByText(/November/)).toBeInTheDocument();
    expect(within(list()).getAllByRole('listitem')).toHaveLength(4);
  });

  it('ticks from another day do not fold anything', () => {
    renderPage({
      day: '2026-11-20',
      takenAt: new Map([
        [doseKey('a', '08:00'), '08:05'],
        [doseKey('d', '08:00'), '08:06'],
      ]),
    });
    expect(
      screen.getByRole('heading', { name: 'Morning' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show doses/ })).toBeNull();
  });
});
