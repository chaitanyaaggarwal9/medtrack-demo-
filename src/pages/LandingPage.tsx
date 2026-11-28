import { Check, Minus } from 'lucide-react';
import AppShell from '../components/AppShell.tsx';
import DayPreview from '../components/DayPreview.tsx';
import { ButtonLink } from '../components/ui/Button.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';

const DOES = [
  'Lists your doses for today in time order, from morning to night.',
  'Lets you tick each dose as you take it, and shows the time you ticked it.',
  'Lets you undo a tick if you tap by mistake.',
  'Shows how many doses are still to take.',
];

const NEVER = [
  'Suggest, calculate or check a dose. It only shows what you typed.',
  'Diagnose anything or give medical advice.',
  'Hold real health data. Everything here is made up for learning.',
];

export default function LandingPage() {
  return (
    <AppShell width="wide">
      <section className="grid items-center gap-x-16 gap-y-12 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="max-w-[16ch] text-3xl font-bold sm:text-5xl">
            Know what you&apos;ve taken today, and what&apos;s still to take.
          </h1>
          <p className="mt-6 max-w-prose text-lg text-quiet sm:text-xl">
            MedTrack is a simple daily checklist for people who take several
            medicines a day. Tick each dose as you take it. Undo it if you tap
            by mistake.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <ButtonLink to="/app">Get started</ButtonLink>
            <TextLink to="/about">About this app</TextLink>
          </div>
        </div>
        <DayPreview />
      </section>

      <section
        aria-labelledby="promise-heading"
        className="mt-24 border-t border-hairline pt-12"
      >
        <h2 id="promise-heading" className="text-2xl font-bold">
          What MedTrack does, and what it never does
        </h2>
        <div className="mt-8 grid gap-x-16 gap-y-10 md:grid-cols-2">
          <div>
            <h3 className="text-xl font-bold">It does</h3>
            <ul className="mt-4 space-y-3">
              {DOES.map((text) => (
                <li key={text} className="flex gap-3">
                  <Check
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-taken"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-bold">It never does</h3>
            <ul className="mt-4 space-y-3">
              {NEVER.map((text) => (
                <li key={text} className="flex gap-3">
                  <Minus
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-quiet"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
