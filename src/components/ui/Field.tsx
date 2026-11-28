import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { cx, focusRing } from './cx.ts';

const control = cx(
  'block w-full min-h-11 rounded-control border bg-surface px-3 py-2 text-lg text-ink',
  'transition-colors duration-(--duration-quick)',
  'hover:border-ink disabled:cursor-not-allowed disabled:bg-paper disabled:text-quiet',
  focusRing,
);

function controlClass(invalid: boolean, className?: string) {
  return cx(
    control,
    invalid ? 'border-2 border-error' : 'border-line',
    className,
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

/** A text-style input. Pair it with a <label>, or use <Field>. */
export function Input({ invalid = false, className, ...rest }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={controlClass(invalid, className)}
      {...rest}
    />
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
};

/** A native select with our styling (native keeps keyboard and screen readers happy). */
export function Select({
  invalid = false,
  className,
  children,
  ...rest
}: SelectProps) {
  return (
    <span className="relative block">
      <select
        aria-invalid={invalid || undefined}
        className={controlClass(
          invalid,
          cx('appearance-none pr-10', className),
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-quiet"
      />
    </span>
  );
}

type FieldProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** Renders the control. Receives the aria props it must spread. */
  children: (aria: {
    id: string;
    'aria-describedby'?: string;
    invalid: boolean;
  }) => ReactNode;
};

/** Label, optional hint, control and error message, wired up for screen readers. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-base text-quiet">
          {hint}
        </p>
      )}
      <div className="mt-2">
        {children({
          id,
          'aria-describedby': describedBy,
          invalid: Boolean(error),
        })}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

/** Error text under a field. Icon + words, never colour alone. */
export function FieldError({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p id={id} className="mt-2 flex items-start gap-2 font-semibold text-error">
      <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
