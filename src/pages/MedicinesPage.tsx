import { Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppShell from '../components/AppShell.tsx';
import { ErrorAlert } from '../components/ui/Alert.tsx';
import { Button, ButtonLink } from '../components/ui/Button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Panel } from '../components/ui/Panel.tsx';
import { SkeletonList } from '../components/ui/Skeleton.tsx';
import { Toast } from '../components/ui/Toast.tsx';
import { api } from '../lib/api.ts';
import type { MedicineDto } from '../lib/api-types.ts';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; medicines: MedicineDto[] };

/** /app/medicines: my medicines, with Edit and Delete (with a confirm step). */
export default function MedicinesPage() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const focusAfter = useRef<string | null>(null);
  const clearMessage = useCallback(() => setMessage(''), []);

  useEffect(() => {
    let active = true;
    api
      .listMedicines()
      .then((medicines) => active && setState({ status: 'ready', medicines }))
      .catch(() => active && setState({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [attempt]);

  // Keep keyboard focus in a sensible place after confirm / cancel / delete.
  useEffect(() => {
    const id = focusAfter.current;
    if (id === null) return;
    focusAfter.current = null;
    document.getElementById(id)?.focus();
  });

  async function remove(medicine: MedicineDto) {
    setBusy(true);
    setError('');
    try {
      await api.deleteMedicine(medicine.id);
      setState((prev) =>
        prev.status === 'ready'
          ? {
              ...prev,
              medicines: prev.medicines.filter((m) => m.id !== medicine.id),
            }
          : prev,
      );
      setConfirmingId(null);
      setMessage(`${medicine.name} was deleted.`);
      focusAfter.current = 'medicines-heading';
    } catch {
      setError(`Could not delete ${medicine.name}. Please try again.`);
    } finally {
      setBusy(false);
    }
  }

  const count =
    state.status === 'ready' && state.medicines.length > 0
      ? `${state.medicines.length} ${state.medicines.length === 1 ? 'medicine' : 'medicines'}, typed exactly as on the label.`
      : undefined;

  return (
    <AppShell title="My medicines">
      <PageHeader
        titleId="medicines-heading"
        title="My medicines"
        description={count}
        actions={
          <ButtonLink to="/app/medicines/new">
            <Plus aria-hidden="true" className="size-5" />
            Add a medicine
          </ButtonLink>
        }
      />
      <Toast message={message} onDismiss={clearMessage} />
      {error && <ErrorAlert className="mt-6">{error}</ErrorAlert>}

      {state.status === 'loading' && (
        <>
          <p role="status" className="sr-only">
            Loading your medicines…
          </p>
          <SkeletonList withBox={false} />
        </>
      )}
      {state.status === 'error' && (
        <div className="mt-8">
          <ErrorAlert>
            We could not load your medicines. Please check your connection and
            try again.
          </ErrorAlert>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setState({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {state.status === 'ready' && state.medicines.length === 0 && (
        <div className="mt-10">
          <EmptyState title="You have no medicines yet.">
            Add your first one with the button above, typed exactly as on the
            label or prescription.
          </EmptyState>
        </div>
      )}
      {state.status === 'ready' && state.medicines.length > 0 && (
        <ul
          className="mt-10 divide-y divide-hairline border-y border-hairline"
          aria-label="My medicines"
        >
          {state.medicines.map((m) => (
            <li key={m.id} className="py-6">
              <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="text-xl font-bold break-words">{m.name}</p>
                  <p className="mt-1 break-words">{m.doseText}</p>
                  <p className="mt-1 text-quiet tabular-nums">
                    Times: {m.times.join(', ')}
                  </p>
                </div>

                {confirmingId !== m.id && (
                  <div className="flex flex-wrap gap-3">
                    <ButtonLink
                      to={`/app/medicines/${m.id}/edit`}
                      aria-label={`Edit ${m.name}`}
                      variant="secondary"
                    >
                      Edit
                    </ButtonLink>
                    <Button
                      id={`delete-${m.id}`}
                      variant="quiet"
                      aria-label={`Delete ${m.name}`}
                      onClick={() => {
                        setConfirmingId(m.id);
                        setMessage('');
                        focusAfter.current = `confirm-delete-${m.id}`;
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>

              {confirmingId === m.id && (
                <Panel
                  tone="error"
                  role="group"
                  aria-label={`Confirm delete ${m.name}`}
                  className="mt-4 animate-fade-in"
                >
                  <p className="font-semibold">
                    Delete {m.name}? Its ticks will be deleted too.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button
                      id={`confirm-delete-${m.id}`}
                      variant="danger"
                      loading={busy}
                      loadingText="Deleting…"
                      onClick={() => void remove(m)}
                    >
                      Yes, delete
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setConfirmingId(null);
                        focusAfter.current = `delete-${m.id}`;
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </Panel>
              )}
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
