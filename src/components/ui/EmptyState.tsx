import type { ReactNode } from 'react';

/** What a screen shows when there is nothing in it yet, and the next step. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-l-4 border-hairline py-2 pl-5">
      <p className="text-xl font-bold">{title}</p>
      {children && (
        <div className="mt-1 max-w-prose text-quiet">{children}</div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
