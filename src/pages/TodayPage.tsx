import { Check, ChevronDown } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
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
  groupByPartOfDay,
  localDayKey,
  msUntilNextLocalMidnight,
  msUntilNextMinute,
  remainingMessage,
  type DoseRow,
  type Medicine,
  type PartOfDay,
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

/** Parts of the day where every dose is already ticked. */
function completeParts(rows: readonly DoseRow[]): Set<PartOfDay> {
  return new Set(
    groupByPartOfDay(rows)
      .filter((group) => group.rows.every((row) => row.taken))
      .map((group) => group.part),
  );
}

const longDate = (date: Date) =>
  date.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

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
  // The current minute, for the "now" line.
  const [now, setNow] = useState(() => new Date());
  // Parts of the day that were already done when the page opened start
  // folded. Parts finished while you are here stay open, so Undo stays
  // right where you are.
  const [foldedAtOpen] = useState(() =>
    completeParts(
      buildTodayRows(
        medicines,
        initialTicks && initialTicks.day === today
          ? initialTicks.takenAt
          : EMPTY_TICKS,
      ),
    ),
  );
  const [opened, setOpened] = useState<ReadonlySet<PartOfDay>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), msUntilNextMinute(now));
    return () => clearTimeout(timer);
  }, [now]);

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

  const groups = groupByPartOfDay(rows);
  const nowTime = formatLocalTime(now);
  // The "now" line goes just before the first dose that is later than now.
  const firstLaterKey = rows.find((row) => row.time > nowTime)?.key;

  const nowLine = (
    <li
      role="presentation"
      className="relative flex items-center gap-3 py-3"
      data-testid="now-line"
    >
      <span className="relative z-10 ml-1.5 size-4 shrink-0 rounded-full border-4 border-paper bg-accent" />
      <span className="h-0.5 flex-1 bg-accent" />
      <span className="text-base font-bold text-accent tabular-nums">{`Now ${nowTime}`}</span>
    </li>
  );

  function toggle(part: PartOfDay) {
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(part)) next.delete(part);
      else next.add(part);
      return next;
    });
  }

  return (
    <AppShell title={"Today's checklist"}>
      <PageHeader
        title={"Today's checklist"}
        description={
          <>
            <p className="font-semibold text-ink">{longDate(now)}</p>
            <p role="status" aria-live="polite">
              {remainingMessage(remaining, rows.length)}
            </p>
          </>
        }
      />
      {/* Separate live region for tick / undo confirmations. */}
      <p aria-live="polite" className="sr-only" data-testid="announcer">
        {announcement}
      </p>
      {saveError && <ErrorAlert className="mt-6">{saveError}</ErrorAlert>}

      {rows.length === 0 ? (
        <div className="mt-10">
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
          aria-label="Doses in time order"
          className="relative mt-10 before:absolute before:top-4 before:bottom-4 before:left-[13px] before:w-0.5 before:bg-hairline"
        >
          {groups.map((group) => {
            const done = group.rows.every((row) => row.taken);
            const foldable = done && foldedAtOpen.has(group.part);
            const folded = foldable && !opened.has(group.part);
            const headingId = `part-${group.part}`;
            return (
              <Fragment key={group.part}>
                {group.rows[0]?.key === firstLaterKey && nowLine}
                <li
                  role="presentation"
                  className={
                    folded
                      ? 'relative my-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-panel bg-taken-soft py-2 pr-2 pl-0'
                      : 'relative flex flex-wrap items-center gap-x-4 gap-y-1 pt-6 pb-1'
                  }
                >
                  {folded ? (
                    <span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-taken text-surface">
                      <Check
                        aria-hidden="true"
                        strokeWidth={3}
                        className="size-4"
                      />
                    </span>
                  ) : (
                    <span className="w-7 shrink-0" />
                  )}
                  <h2
                    id={headingId}
                    className={
                      folded
                        ? 'text-lg font-bold'
                        : 'text-lg font-bold text-quiet'
                    }
                  >
                    {group.part}
                    {folded && (
                      <span className="font-semibold text-ink">
                        {`: all ${group.rows.length} taken`}
                      </span>
                    )}
                  </h2>
                  {foldable && (
                    <Button
                      variant="quiet"
                      size="sm"
                      className="ml-auto"
                      aria-expanded={!folded}
                      aria-label={`${folded ? 'Show' : 'Hide'} doses for ${group.part.toLowerCase()}`}
                      onClick={() => toggle(group.part)}
                    >
                      {folded ? 'Show doses' : 'Hide doses'}
                      <ChevronDown
                        aria-hidden="true"
                        className={`size-4 transition-transform duration-(--duration-calm) ${folded ? '' : 'rotate-180'}`}
                      />
                    </Button>
                  )}
                </li>
                {!folded &&
                  group.rows.map((row, index) => {
                    const inputId = `dose-${row.key}`;
                    return (
                      <Fragment key={row.key}>
                        {index > 0 && row.key === firstLaterKey && nowLine}
                        <li className="relative flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
                          <Checkbox
                            id={inputId}
                            checked={row.taken}
                            // Once ticked, only Undo can remove the tick.
                            disabled={row.taken}
                            onChange={() => tick(row)}
                            className="relative z-10 mt-0.5 rounded-control bg-paper"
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
                          <span
                            className={`items-center gap-2 pl-11 sm:flex sm:w-auto sm:pl-0 ${row.taken ? 'flex w-full' : 'hidden'}`}
                          >
                            {row.taken ? (
                              <>
                                <Badge
                                  tone="taken"
                                  icon={
                                    <Check
                                      aria-hidden="true"
                                      className="size-4"
                                    />
                                  }
                                >
                                  Taken at{' '}
                                  <time dateTime={row.takenAt}>
                                    {row.takenAt}
                                  </time>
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
                              </>
                            ) : (
                              <Badge className="hidden sm:inline-flex">
                                To take
                              </Badge>
                            )}
                          </span>
                        </li>
                      </Fragment>
                    );
                  })}
              </Fragment>
            );
          })}
          {firstLaterKey === undefined && nowLine}
        </ul>
      )}

      {saved && rows.length > 0 && (
        <p className="mt-10">
          <TextLink to="/app/medicines">Edit my medicines</TextLink>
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
