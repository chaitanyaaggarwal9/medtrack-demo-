import Disclaimer from '../components/Disclaimer.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold sm:text-5xl">About MedTrack Demo</h1>

        <section aria-labelledby="what-heading" className="mt-8">
          <h2 id="what-heading" className="text-xl font-semibold">
            What the app is
          </h2>
          <p className="mt-2 text-quiet">
            MedTrack Demo helps adults who take several medicines a day tick off
            each dose and see at a glance what is still to take. It only shows
            what you typed in. It never suggests or calculates a dose.
          </p>
        </section>

        <section aria-labelledby="learning-heading" className="mt-8">
          <h2 id="learning-heading" className="text-xl font-semibold">
            A learning project
          </h2>
          <p className="mt-2 text-quiet">
            This app was built by a student while learning to make web apps. It
            is not a medical device and has not been checked by doctors.
          </p>
        </section>

        <section aria-labelledby="data-heading" className="mt-8">
          <h2 id="data-heading" className="text-xl font-semibold">
            All data is fake
          </h2>
          <p className="mt-2 text-quiet">
            Every medicine and dose you see is made up. Please do not enter real
            personal or health information.
          </p>
        </section>

        <section aria-labelledby="disclaimer-heading" className="mt-8">
          <h2 id="disclaimer-heading" className="text-xl font-semibold">
            Disclaimer
          </h2>
          <p className="mt-2 text-quiet">
            MedTrack Demo does not diagnose, give medical advice or tell you
            what to take. Always follow your doctor or pharmacist. In an
            emergency, call your local emergency number.
          </p>
        </section>

        <TextLink to="/" className="mt-10 inline-block">
          Back to home
        </TextLink>
      </main>

      <Disclaimer />
    </div>
  );
}
