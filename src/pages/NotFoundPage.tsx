import AppShell from '../components/AppShell.tsx';
import { ButtonLink } from '../components/ui/Button.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';

/** Any address we do not know. */
export default function NotFoundPage() {
  return (
    <AppShell title="Page not found">
      <PageHeader
        title="Page not found"
        description="This address does not match any page in MedTrack. It may have been typed wrong, or the page has moved."
      />
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <ButtonLink to="/app">Open today&apos;s checklist</ButtonLink>
        <TextLink to="/">Go to the home page</TextLink>
      </div>
    </AppShell>
  );
}
