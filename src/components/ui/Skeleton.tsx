import { cx } from './cx.ts';

/** A grey placeholder shaped like the content that is loading. Hidden from screen readers. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'block animate-pulse rounded-control bg-hairline motion-reduce:animate-none',
        className,
      )}
    />
  );
}

/** Placeholder rows that match a list of doses or medicines, so nothing jumps. */
export function SkeletonList({
  rows = 3,
  withBox = true,
}: {
  rows?: number;
  /** Show a checkbox-shaped square at the start of each row. */
  withBox?: boolean;
}) {
  return (
    <ul aria-hidden="true" className="mt-8 space-y-6">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4">
          {withBox && <Skeleton className="size-7 shrink-0" />}
          {withBox && <Skeleton className="h-6 w-14 shrink-0" />}
          <span className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-1/4" />
          </span>
        </li>
      ))}
    </ul>
  );
}
