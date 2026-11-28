import { TextLink } from './ui/TextLink.tsx';

/** Footer on every page: the medical disclaimer, then small print and links. */
export default function Disclaimer() {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="max-w-prose font-semibold text-ink">
          For education only. Not medical advice. In an emergency, call your
          local emergency number.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-base text-quiet">
          <p>MedTrack is a student learning project. All data is made up.</p>
          <nav aria-label="Footer">
            <TextLink to="/about">About this project</TextLink>
          </nav>
        </div>
      </div>
    </footer>
  );
}
