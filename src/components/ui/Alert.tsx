import { CircleAlert } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import { cx, focusRing } from './cx.ts';

/**
 * A message that something went wrong and how to fix it.
 * Red is only for real errors, so this is the only red box in the app.
 */
export function ErrorAlert({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      role="alert"
      className={cx(
        'flex items-start gap-3 rounded-control border border-error bg-error-soft p-4 font-semibold text-ink',
        focusRing,
        className,
      )}
      {...rest}
    >
      <CircleAlert
        aria-hidden="true"
        className="mt-1 size-5 shrink-0 text-error"
      />
      <span>{children}</span>
    </p>
  );
}
