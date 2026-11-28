/**
 * The MedTrack mark: a tiny piece of the day's timeline. A filled dot
 * (taken) and an open dot (still to take), each with its dose line.
 * Same drawing as public/favicon.svg.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <g className="stroke-on-accent" strokeLinecap="round">
        <path d="M11 6.5v19" strokeWidth="2" opacity="0.5" />
        <path d="M18 11h7" strokeWidth="2.5" />
        <path d="M18 21h5" strokeWidth="2.5" opacity="0.7" />
      </g>
      <circle cx="11" cy="11" r="3.5" className="fill-on-accent" />
      <circle
        cx="11"
        cy="21"
        r="3"
        strokeWidth="2"
        className="fill-accent stroke-on-accent"
      />
    </svg>
  );
}
