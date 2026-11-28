import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx, focusRing } from './cx.ts';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold no-underline select-none ' +
  'transition-colors duration-(--duration-quick) ease-(--ease-calm) ' +
  'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover active:translate-y-px ' +
    'disabled:bg-line disabled:text-paper',
  secondary:
    'border border-line bg-surface text-ink hover:border-ink hover:bg-paper active:bg-hairline ' +
    'disabled:text-quiet disabled:hover:border-line',
  quiet:
    'text-accent underline-offset-4 hover:bg-taken-soft hover:underline active:bg-hairline disabled:text-quiet',
  danger:
    'bg-error text-surface hover:opacity-90 active:translate-y-px disabled:opacity-60',
};

// Both sizes keep a tap target of at least 44 x 44 px.
const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 text-lg',
  sm: 'min-h-11 min-w-11 px-3 text-base',
};

function buttonClass(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cx(base, variants[variant], sizes[size], focusRing, className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, sets aria-busy and blocks clicks. */
  loading?: boolean;
  /** Text shown while loading, for example "Saving…". */
  loadingText?: ReactNode;
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {loading && (
        <LoaderCircle
          aria-hidden="true"
          className="size-5 animate-spin motion-reduce:animate-none"
        />
      )}
      {loading && loadingText !== undefined ? loadingText : children}
    </button>
  );
}

type ButtonLinkProps = LinkProps & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** A link that looks like a button (it navigates, so it stays a link). */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: ButtonLinkProps) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}
