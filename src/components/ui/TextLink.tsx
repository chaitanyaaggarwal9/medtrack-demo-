import { Link, type LinkProps } from 'react-router';
import { cx, focusRing } from './cx.ts';

const textLinkClass = cx(
  'rounded-[2px] font-semibold text-accent underline decoration-1 underline-offset-4',
  'hover:decoration-2 hover:text-accent-hover',
  focusRing,
);

/** An inline text link inside the app. */
export function TextLink({ className, ...rest }: LinkProps) {
  return <Link className={cx(textLinkClass, className)} {...rest} />;
}
