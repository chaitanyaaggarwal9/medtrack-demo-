import { CircleCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { cx, focusRing } from './cx.ts';

type ToastProps = {
  /** Empty string = no toast. */
  message: string;
  onDismiss: () => void;
  /** Hide after this many ms. Long enough to read (default 6 s). */
  duration?: number;
};

/**
 * A short confirmation at the bottom of the screen ("Medicine saved.").
 * Read out by screen readers through its own live region.
 */
export function Toast({ message, onDismiss, duration = 6000 }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onDismiss]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center"
    >
      {message && (
        <div className="pointer-events-auto flex max-w-md animate-fade-in items-center gap-3 rounded-panel bg-ink py-2 pr-2 pl-4 text-paper shadow-float">
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
          <p className="flex-1 font-semibold">{message}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close message"
            className={cx(
              'inline-flex size-11 items-center justify-center rounded-control hover:bg-paper/15',
              focusRing,
              'focus-visible:outline-paper',
            )}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
