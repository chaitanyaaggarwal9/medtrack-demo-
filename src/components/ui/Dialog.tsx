import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from './cx.ts';

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  /** The buttons at the bottom, for example Cancel and Save. */
  actions: ReactNode;
};

/**
 * A modal dialog built on the native <dialog> element: the browser traps
 * focus, closes it with Escape and returns focus to where it was.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // jsdom (tests) has no showModal; fall back to the open attribute.
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cx(
        'm-auto w-[calc(100%-2rem)] max-w-md rounded-panel bg-surface p-6 text-ink shadow-dialog',
        'backdrop:bg-ink/40 open:animate-fade-in',
      )}
    >
      <h2 id={titleId} className="text-2xl font-bold">
        {title}
      </h2>
      {children && <div className="mt-3 text-quiet">{children}</div>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">{actions}</div>
    </dialog>
  );
}
