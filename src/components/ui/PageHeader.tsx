import type { ReactNode } from 'react';
import { cx, focusRing } from './cx.ts';

type PageHeaderProps = {
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons or links on the right (below on phones). */
  actions?: ReactNode;
  /** Give the h1 an id + tabIndex=-1 so focus can be moved to it. */
  titleId?: string;
};

/** The page's one h1, with an optional description and actions. */
export function PageHeader({
  title,
  description,
  actions,
  titleId,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0">
        <h1
          id={titleId}
          tabIndex={titleId ? -1 : undefined}
          className={cx('text-3xl font-bold sm:text-5xl', titleId && focusRing)}
        >
          {title}
        </h1>
        {description && (
          <div className="mt-2 max-w-prose text-lg text-quiet">
            {description}
          </div>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
