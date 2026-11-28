import Disclaimer from '../components/Disclaimer.tsx';
import { ButtonLink } from '../components/ui/Button.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';

const APP_NAME = 'MedTrack Demo';

const features = [
  {
    title: "Today's checklist",
    text: 'Tick each dose when you take it and see what is still to take, in time order.',
  },
  {
    title: 'Gentle overdue note',
    text: 'A calm message on the page when a dose time has passed and it is not ticked yet.',
  },
  {
    title: 'Weekly view',
    text: 'A simple chart of doses taken compared with doses planned over the last 7 days.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24">
          <h1 className="text-4xl font-bold sm:text-5xl">{APP_NAME}</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-quiet">
            Helps adults who take several medicines a day tick off each dose and
            see at a glance what is still to take.
          </p>
          <ButtonLink to="/app" className="mt-8">
            Get started
          </ButtonLink>
          <p className="mt-4">
            <TextLink to="/about">About this app</TextLink>
          </p>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-5xl px-4 pb-16 sm:px-6"
        >
          <h2 id="features-heading" className="sr-only">
            Features
          </h2>
          <ul className="grid gap-6 sm:grid-cols-3">
            {features.map((feature) => (
              <li
                key={feature.title}
                className="rounded-panel border border-hairline bg-surface p-6"
              >
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-quiet">{feature.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Disclaimer />
    </div>
  );
}
