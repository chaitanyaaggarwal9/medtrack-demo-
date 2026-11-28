import { Check } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import { cx, focusRing } from './cx.ts';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

/**
 * A native checkbox with a larger, calmer look. The real <input> stays in
 * the page, so keyboard, labels and screen readers work as usual.
 * Put it inside a 44 px tall row so the tap target is big enough.
 */
export function Checkbox({ className, ...rest }: CheckboxProps) {
  return (
    <span className={cx('relative inline-grid size-7 shrink-0', className)}>
      <input
        type="checkbox"
        className={cx(
          'peer col-start-1 row-start-1 size-7 cursor-pointer appearance-none rounded-control',
          'border-2 border-line bg-surface',
          'transition-colors duration-(--duration-quick) ease-(--ease-calm)',
          'hover:border-ink checked:border-taken checked:bg-taken',
          'disabled:cursor-default disabled:checked:border-taken disabled:checked:bg-taken',
          'disabled:not-checked:bg-paper disabled:not-checked:border-hairline',
          focusRing,
        )}
        {...rest}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className="pointer-events-none col-start-1 row-start-1 size-5 place-self-center text-surface opacity-0 transition-opacity duration-(--duration-quick) peer-checked:opacity-100"
      />
    </span>
  );
}
