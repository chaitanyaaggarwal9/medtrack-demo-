import { Check } from 'lucide-react';
import { useId } from 'react';

/** Made-up example rows (the same names as the app's demo data). */
const AFTERNOON = [
  { time: '13:00', name: 'Medicine B', dose: '2 capsules', takenAt: '13:04' },
];
const EVENING = [
  { time: '18:00', name: 'Medicine C', dose: '1 tablet' },
  { time: '20:00', name: 'Medicine D', dose: '1 tablet' },
];
const MORNING = [
  { time: '08:00', name: 'Medicine A', dose: '5 ml' },
  { time: '08:00', name: 'Medicine D', dose: '1 tablet' },
];

function Dot({ taken }: { taken: boolean }) {
  return taken ? (
    <span className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full bg-taken text-surface">
      <Check strokeWidth={3} className="size-3.5" />
    </span>
  ) : (
    <span className="relative z-10 size-6 shrink-0 rounded-full border-2 border-line bg-surface" />
  );
}

function Row({
  time,
  name,
  dose,
  takenAt,
}: {
  time: string;
  name: string;
  dose: string;
  takenAt?: string;
}) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Dot taken={takenAt !== undefined} />
      <span className="w-12 shrink-0 font-bold tabular-nums">{time}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{name}</span>
        <span className="block text-base text-quiet">
          {dose}
          {takenAt && <span className="text-taken">, taken {takenAt}</span>}
        </span>
      </span>
    </div>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="pt-3 pb-1 pl-9 text-base font-semibold text-quiet">
      {children}
    </p>
  );
}

/**
 * The home page illustration: an example day that folds up as you go.
 * On first load the finished morning folds into one line (the one moment
 * of motion on the site; skipped when "reduce motion" is on).
 * Purely visual: screen readers get the figcaption instead.
 */
export default function DayPreview() {
  const captionId = useId();
  return (
    <figure
      aria-labelledby={captionId}
      className="w-full max-w-sm justify-self-center md:justify-self-end"
    >
      <div
        aria-hidden="true"
        className="relative rounded-panel border border-hairline bg-surface p-5 shadow-float select-none"
      >
        {/* The timeline spine behind the dots. */}
        <span className="absolute top-8 bottom-8 left-[31px] w-0.5 bg-hairline" />

        {/* Summary and rows share one grid cell: the rows fold away and
            the summary appears in the same place. */}
        <div className="grid">
          <div className="mt-fold-summary relative z-10 col-start-1 row-start-1 flex items-center gap-3 self-start rounded-panel bg-taken-soft px-3 py-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-taken text-surface">
              <Check strokeWidth={3} className="size-3.5" />
            </span>
            <span className="font-semibold">Morning: all 2 taken</span>
          </div>
          <div className="mt-fold-rows col-start-1 row-start-1">
            <div className="min-h-0 overflow-hidden">
              <SectionLabel>Morning</SectionLabel>
              {MORNING.map((row) => (
                <Row key={row.name} {...row} takenAt="08:05" />
              ))}
            </div>
          </div>
        </div>

        <SectionLabel>Afternoon</SectionLabel>
        {AFTERNOON.map((row) => (
          <Row key={row.name} {...row} />
        ))}

        <div className="relative z-10 my-2 flex items-center gap-2">
          <span className="h-0.5 flex-1 bg-accent" />
          <span className="text-base font-bold text-accent tabular-nums">
            Now 15:20
          </span>
          <span className="h-0.5 w-6 bg-accent" />
        </div>

        <SectionLabel>Evening</SectionLabel>
        {EVENING.map((row) => (
          <Row key={row.time} {...row} />
        ))}
      </div>
      <figcaption
        id={captionId}
        className="mt-3 text-center text-base text-quiet"
      >
        An example day with made-up medicines. Morning is done and folded away;
        two evening doses are still to take.
      </figcaption>
    </figure>
  );
}
