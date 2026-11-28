import type { HTMLAttributes } from 'react';
import { cx } from './cx.ts';

type PanelTone = 'plain' | 'taken' | 'error';

const tones: Record<PanelTone, string> = {
  plain: 'border-hairline bg-surface',
  taken: 'border-transparent bg-taken-soft',
  error: 'border-error bg-error-soft',
};

type PanelProps = HTMLAttributes<HTMLDivElement> & { tone?: PanelTone };

/**
 * A quiet raised area. Use sparingly: most hierarchy comes from space and
 * type, not boxes. Good uses: a folded "all taken" section, a confirm step.
 */
export function Panel({ tone = 'plain', className, ...rest }: PanelProps) {
  return (
    <div
      className={cx('rounded-panel border p-4 sm:p-6', tones[tone], className)}
      {...rest}
    />
  );
}
