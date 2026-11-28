import type { ReactNode } from 'react';
import { cx } from './cx.ts';

type BadgeTone = 'neutral' | 'taken';

const tones: Record<BadgeTone, string> = {
  neutral: 'text-quiet',
  taken: 'bg-taken-soft text-taken',
};

/** A short status label. Always words (plus an optional icon), never colour alone. */
export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-base font-semibold',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
