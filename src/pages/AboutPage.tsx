import AppShell from '../components/AppShell.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';

export default function AboutPage() {
  return (
    <AppShell title="About">
      <PageHeader
        title="About MedTrack"
        description="A student learning project. Made-up data only."
      />

      <section aria-labelledby="what-heading" className="mt-12 max-w-prose">
        <h2 id="what-heading" className="text-2xl font-bold">
          What the app is
        </h2>
        <p className="mt-3">
          MedTrack helps adults who take several medicines a day tick off each
          dose and see at a glance what is still to take. It only shows what you
          typed in. It never suggests or calculates a dose.
        </p>
      </section>

      <section aria-labelledby="learning-heading" className="mt-12 max-w-prose">
        <h2 id="learning-heading" className="text-2xl font-bold">
          A learning project
        </h2>
        <p className="mt-3">
          This app was built by a student while learning to make web apps. It is
          not a medical device and has not been checked by doctors.
        </p>
      </section>

      <section aria-labelledby="data-heading" className="mt-12 max-w-prose">
        <h2 id="data-heading" className="text-2xl font-bold">
          All data is fake
        </h2>
        <p className="mt-3">
          Every medicine and dose you see is made up. Please do not enter real
          personal or health information.
        </p>
      </section>

      <section
        aria-labelledby="disclaimer-heading"
        className="mt-12 max-w-prose"
      >
        <h2 id="disclaimer-heading" className="text-2xl font-bold">
          Disclaimer
        </h2>
        <p className="mt-3">
          MedTrack does not diagnose, give medical advice or tell you what to
          take. Always follow your doctor or pharmacist. In an emergency, call
          your local emergency number.
        </p>
      </section>

      <TextLink to="/" className="mt-12 inline-block">
        Back to home
      </TextLink>
    </AppShell>
  );
}
