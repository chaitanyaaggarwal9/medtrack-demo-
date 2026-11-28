import { useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import AppShell from '../components/AppShell.tsx';
import { ErrorAlert } from '../components/ui/Alert.tsx';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Checkbox } from '../components/ui/Checkbox.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';
import { mockMedicines } from '../mocks/medicines.ts';
import {
  buildTodayRows,
  formatLocalTime,
  localDayKey,
  msUntilNextLocalMidnight,
  remainingMessage,
  type DoseRow,
  type Medicine,
} from '../lib/doses.ts';

/** Ticks belong to one local calendar day; a new day starts empty. */
export type Ticks = {
  day: string;
  takenAt: ReadonlyMap<string, string>;
};

type TodayPageProps = {
  medicines?: readonly Medicine[];
  /** Ticks already saved (from the API). */
  initialTicks?: Ticks;
  /** Save a tick. If it throws, the tick is taken back and an error shown. */
  onTick?: (row: DoseRow, day: string) => Promise<void>;
  /** Remove a saved tick. If it throws, the tick comes back. */
  onUndo?: (row: DoseRow, day: string) => Promise<void>;
};

const EMPTY_TICKS: ReadonlyMap<string, string> = new Map();

export default function TodayPage({
  medicines = mockMedicines,
  initialTicks,
  onTick,
  onUndo,
}: TodayPageProps) {
  // "Today" is the user's own calendar day and resets at their midnight.
  const [today, setToday] = useState(() => localDayKey(new Date()));
  const [ticks, setTicks] = useState<Ticks>(
    () => initialTicks ?? { day: today, takenAt: EMPTY_TICKS },
  );
  const [announcement, setAnnouncement] = useState('');
  const [saveError, setSaveError] = useState('');
  const saved = onTick !== undefined;
  const pendingFocusId = useRef<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => setToday(localDayKey(new Date())),
      msUntilNextLocalMidnight(new Date()),
    );
    return () => clearTimeout(timer);
  }, [today]);

  // Move focus after a tick (to Undo) or an undo (back to the checkbox),
  // so keyboard users never lose their place.
  useEffect(() => {
    const id = pendingFocusId.current;
    if (id === null) return;
    pendingFocusId.current = null;
    document.getElementById(id)?.focus();
  });

  const takenAt = ticks.day === today ? ticks.takenAt : EMPTY_TICKS;
  const rows = useMemo(
    () => buildTodayRows(medicines, takenAt),
    [medicines, takenAt],
  );
  const remaining = rows.filter((row) => !row.taken).length;

  function tick(row: DoseRow) {
    // Never re-tick a taken dose (that would overwrite its time); only Undo
    // can remove a tick.
    if (row.taken) return;
    const now = new Date();
    const day = localDayKey(now);
    const time = formatLocalTime(now);
    setToday(day);
    setTicks((prev) => {
      const base = prev.day === day ? prev.takenAt : EMPTY_TICKS;
      if (base.has(row.key)) return prev;
      const next = new Map(base);
      next.set(row.key, time);
      return { day, takenAt: next };
    });
    setAnnouncement(`${row.name} at ${row.time} marked as taken at ${time}.`);
    setSaveError('');
    pendingFocusId.current = `undo-${row.key}`;

    onTick?.(row, day).catch(() => {
      // Saving failed: take the tick back so the screen matches the data.
      setTicks((prev) => {
        if (prev.day !== day || !prev.takenAt.has(row.key)) return prev;
        const next = new Map(prev.takenAt);
        next.delete(row.key);
        return { day, takenAt: next };
      });
      setSaveError(
        `Could not save the tick for ${row.name} at ${row.time}. Please try again.`,
      );
    });
  }

  function undo(row: DoseRow) {
    const day = ticks.day;
    const previousTime = row.takenAt;
    setTicks((prev) => {
      const next = new Map(prev.takenAt);
      next.delete(row.key);
      return { day: prev.day, takenAt: next };
    });
    setAnnouncement(`Tick undone for ${row.name} at ${row.time}.`);
    setSaveError('');
    pendingFocusId.current = `dose-${row.key}`;

    onUndo?.(row, day).catch(() => {
      // Undo failed: put the tick back.
      setTicks((prev) => {
        if (prev.day !== day || previousTime === undefined) return prev;
        const next = new Map(prev.takenAt);
        next.set(row.key, previousTime);
        return { day, takenAt: next };
      });
      setSaveError(
        `Could not undo the tick for ${row.name} at ${row.time}. Please try again.`,
      );
    });
  }

  return (
    <AppShell title={"Today's checklist"}>
      <PageHeader
        title={"Today's checklist"}
        description={
          <p role="status" aria-live="polite">
            {remainingMessage(remaining, rows.length)}
          </p>
        }
      />
      {/* Separate live region for tick / undo confirmations. */}
      <p aria-live="polite" className="sr-only" data-testid="announcer">
        {announcement}
      </p>
      {saveError && <ErrorAlert className="mt-6">{saveError}</ErrorAlert>}

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Nothing to take today"
            action={<TextLink to="/app/medicines/new">Add a medicine</TextLink>}
          >
            Add your medicines exactly as written on the label, and they will
            show here in time order.
          </EmptyState>
        </div>
      ) : (
        <ul
          className="mt-8 divide-y divide-hairline border-y border-hairline"
          aria-label="Doses in time order"
        >
          {rows.map((row) => {
            const inputId = `dose-${row.key}`;
            return (
              <li
                key={row.key}
                className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 py-4"
              >
                <Checkbox
                  id={inputId}
                  checked={row.taken}
                  // Once ticked, only Undo can remove the tick.
                  disabled={row.taken}
                  onChange={() => tick(row)}
                />
                <label
                  htmlFor={inputId}
                  className={`flex min-w-0 flex-1 items-baseline gap-4 ${row.taken ? '' : 'cursor-pointer'}`}
                >
                  <time
                    dateTime={row.time}
                    className="w-14 shrink-0 text-xl font-bold tabular-nums"
                  >
                    {row.time}
                  </time>
                  <span className="min-w-0">
                    <span
                      data-dose-name
                      className="block font-bold break-words"
                    >
                      {row.name}
                    </span>
                    <span className="block text-quiet break-words">
                      {row.dose}
                    </span>
                  </span>
                </label>
                {row.taken ? (
                  <span className="flex items-center gap-2">
                    <Badge
                      tone="taken"
                      icon={<Check aria-hidden="true" className="size-4" />}
                    >
                      Taken at <time dateTime={row.takenAt}>{row.takenAt}</time>
                    </Badge>
                    <Button
                      id={`undo-${row.key}`}
                      variant="quiet"
                      size="sm"
                      onClick={() => undo(row)}
                      aria-label={`Undo tick for ${row.name} at ${row.time}`}
                    >
                      Undo
                    </Button>
                  </span>
                ) : (
                  <Badge>To take</Badge>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {saved && rows.length > 0 && (
        <p className="mt-8">
          <TextLink to="/app/medicines">Manage medicines</TextLink>
        </p>
      )}

      <p className="mt-6 text-base text-quiet">
        {saved
          ? 'Demo data only. Ticks are saved for the demo user.'
          : 'Sample data only. Ticks are not saved yet and reset when you reload the page.'}
      </p>
    </AppShell>
  );
}
