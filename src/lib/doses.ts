/** A medicine as the user typed it. Text fields are shown exactly as typed. */
export type Medicine = {
  id: string;
  name: string;
  /** Amount to take, e.g. "1 tablet". */
  dose: string;
  /** Planned times in 24-hour "HH:MM" format. One row is shown per time. */
  times: readonly string[];
};

/** One row on today's checklist: a single medicine at a single time. */
export type DoseRow = {
  /** Stable key for this medicine + time, e.g. "3-0800". */
  key: string;
  medicineId: string;
  name: string;
  dose: string;
  time: string;
  taken: boolean;
  /** Local "HH:MM" when the dose was ticked, if taken. */
  takenAt?: string;
};

export function doseKey(medicineId: string, time: string): string {
  return `${medicineId}-${time.replace(':', '')}`;
}

/**
 * Turns medicines into one row per planned time, ordered by time
 * (earliest first). Rows at the same time are ordered A–Z by name.
 */
export function buildTodayRows(
  medicines: readonly Medicine[],
  takenAt: ReadonlyMap<string, string>,
): DoseRow[] {
  const rows: DoseRow[] = medicines.flatMap((medicine) =>
    medicine.times.map((time) => {
      const key = doseKey(medicine.id, time);
      const at = takenAt.get(key);
      return {
        key,
        medicineId: medicine.id,
        name: medicine.name,
        dose: medicine.dose,
        time,
        taken: at !== undefined,
        ...(at !== undefined ? { takenAt: at } : {}),
      };
    }),
  );

  return rows.sort(
    (a, b) =>
      // Zero-padded "HH:MM" strings sort correctly as plain text.
      a.time.localeCompare(b.time) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
      a.medicineId.localeCompare(b.medicineId),
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The user's own calendar day, e.g. "2026-11-07" (local time, not UTC). */
export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local 24-hour "HH:MM". */
export function formatLocalTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Milliseconds from `date` until the next local midnight. */
export function msUntilNextLocalMidnight(date: Date): number {
  const midnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
  );
  return midnight.getTime() - date.getTime();
}

/** The summary line. Plain facts only: no praise or advice. */
export function remainingMessage(remaining: number, total: number): string {
  if (total === 0) return 'No doses planned for today.';
  const noun = total === 1 ? 'dose' : 'doses';
  if (remaining === 0) return `All ${total} ${noun} ticked for today.`;
  return `${remaining} of ${total} ${noun} still to take.`;
}

export type PartOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

/**
 * Fixed ranges so every time has one place: Morning before 12:00,
 * Afternoon 12:00–16:59, Evening 17:00–20:59, Night 21:00 and later.
 */
export function partOfDay(time: string): PartOfDay {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  if (hour < 21) return 'Evening';
  return 'Night';
}

export type DayGroup = { part: PartOfDay; rows: DoseRow[] };

/** Splits time-ordered rows into parts of the day. Empty parts are left out. */
export function groupByPartOfDay(rows: readonly DoseRow[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const row of rows) {
    const part = partOfDay(row.time);
    const last = groups.at(-1);
    if (last?.part === part) last.rows.push(row);
    else groups.push({ part, rows: [row] });
  }
  return groups;
}

/** Milliseconds from `date` until the next whole minute. */
export function msUntilNextMinute(date: Date): number {
  return 60_000 - (date.getSeconds() * 1000 + date.getMilliseconds());
}
