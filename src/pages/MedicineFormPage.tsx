import { Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import AppShell from '../components/AppShell.tsx';
import { ErrorAlert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Field, FieldError, Input } from '../components/ui/Field.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { TextLink } from '../components/ui/TextLink.tsx';
import { api, ApiError } from '../lib/api.ts';
import { partOfDay } from '../lib/doses.ts';
import {
  fieldErrors,
  MAX_TEXT,
  MAX_TIMES,
  medicineInputSchema,
} from '../lib/validation.ts';

type Errors = Record<string, string>;

/** Focus an element after React has drawn the change. */
const focusSoon = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());
type Load = 'loading' | 'ready' | 'not-found' | 'error';

/**
 * /app/medicines/new and /app/medicines/:id/edit.
 * The user types name, dose and times exactly as on the label: the app
 * never suggests, calculates or checks a dose.
 */
export default function MedicineFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [doseText, setDoseText] = useState('');
  const [times, setTimes] = useState<string[]>(['']);
  const [errors, setErrors] = useState<Errors>({});
  const [load, setLoad] = useState<Load>(editing ? 'loading' : 'ready');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    let active = true;
    api
      .getMedicine(id)
      .then((m) => {
        if (!active) return;
        setName(m.name);
        setDoseText(m.doseText);
        setTimes(m.times.length > 0 ? m.times : ['']);
        setLoad('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        const notFound =
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400);
        setLoad(notFound ? 'not-found' : 'error');
      });
    return () => {
      active = false;
    };
  }, [id]);

  function showErrors(next: Errors) {
    setErrors(next);
    // Move focus to the first field that needs fixing.
    const first = next.name
      ? 'name'
      : next.doseText
        ? 'doseText'
        : next.times
          ? 'time-0'
          : 'form-error';
    requestAnimationFrame(() => document.getElementById(first)?.focus());
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = medicineInputSchema.safeParse({
      name,
      doseText,
      times: times.filter((t) => t !== ''),
    });
    if (!result.success) {
      showErrors(fieldErrors(result.error));
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      if (editing) await api.updateMedicine(id, result.data);
      else await api.createMedicine(result.data);
      navigate('/app/medicines');
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        showErrors(error.fields);
      } else {
        showErrors({
          form:
            error instanceof ApiError && error.status === 404
              ? 'We could not find that medicine. It may have been deleted.'
              : 'Could not save. Please check your connection and try again.',
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const title = editing ? 'Edit medicine' : 'Add a medicine';

  if (load !== 'ready') {
    return (
      <AppShell title={title}>
        <PageHeader title={title} />
        {load === 'loading' ? (
          <>
            <p role="status" className="mt-2 text-lg text-quiet">
              Loading this medicine…
            </p>
            <div aria-hidden="true" className="mt-8 space-y-8">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-2/3" />
            </div>
          </>
        ) : (
          <ErrorAlert className="mt-6">
            {load === 'not-found'
              ? 'We could not find that medicine.'
              : 'We could not load this medicine. Please reload the page.'}
          </ErrorAlert>
        )}
        <p className="mt-6">
          <TextLink to="/app/medicines">Back to my medicines</TextLink>
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell title={title}>
      <PageHeader
        title={title}
        description="Type everything exactly as it is written on the label or prescription. All fields are required."
      />

      {errors.form && (
        <ErrorAlert id="form-error" tabIndex={-1} className="mt-6">
          {errors.form}
        </ErrorAlert>
      )}

      <form
        noValidate
        onSubmit={(e) => void onSubmit(e)}
        className="mt-8 max-w-lg space-y-8"
      >
        <Field id="name" label="Medicine name" error={errors.name}>
          {(aria) => (
            <Input
              {...aria}
              value={name}
              maxLength={MAX_TEXT}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>

        <Field
          id="doseText"
          label="Dose"
          hint="For example: 1 tablet"
          error={errors.doseText}
        >
          {(aria) => (
            <Input
              {...aria}
              value={doseText}
              maxLength={MAX_TEXT}
              autoComplete="off"
              onChange={(e) => setDoseText(e.target.value)}
            />
          )}
        </Field>

        <fieldset
          aria-describedby={
            ['times-hint', errors.times ? 'times-error' : '']
              .filter(Boolean)
              .join(' ') || undefined
          }
        >
          <legend className="font-semibold">Times</legend>
          <p id="times-hint" className="text-base text-quiet">
            One time for each dose, as on the label. Today shows them in time
            order.
          </p>
          <ul className="mt-3 space-y-4">
            {times.map((time, index) => (
              <li
                key={index}
                className="flex flex-wrap items-end gap-x-4 gap-y-2"
              >
                <div className="min-w-40 flex-1">
                  <label
                    htmlFor={`time-${index}`}
                    className="block text-base text-quiet"
                  >
                    Time {index + 1}
                  </label>
                  <Input
                    id={`time-${index}`}
                    type="time"
                    value={time}
                    invalid={Boolean(errors.times)}
                    aria-describedby={time ? `time-${index}-part` : undefined}
                    className="mt-1 tabular-nums"
                    onChange={(e) =>
                      setTimes((prev) =>
                        prev.map((t, i) => (i === index ? e.target.value : t)),
                      )
                    }
                  />
                </div>
                {/* Where this dose will sit on Today. */}
                <p
                  id={`time-${index}-part`}
                  className="flex min-h-11 w-24 items-center text-base text-quiet"
                >
                  {/^\d{2}:\d{2}$/.test(time) ? partOfDay(time) : ''}
                </p>
                {times.length > 1 && (
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setTimes((prev) => prev.filter((_, i) => i !== index));
                      // Keep keyboard focus nearby once this row is gone.
                      focusSoon(`time-${Math.max(0, index - 1)}`);
                    }}
                  >
                    Remove time {index + 1}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {times.length < MAX_TIMES && (
            <Button
              variant="secondary"
              onClick={() => {
                setTimes((prev) => [...prev, '']);
                focusSoon(`time-${times.length}`);
              }}
              className="mt-4"
            >
              <Plus aria-hidden="true" className="size-5" />
              Add another time
            </Button>
          )}
          {errors.times && (
            <FieldError id="times-error">{errors.times}</FieldError>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center gap-6">
          <Button type="submit" loading={saving} loadingText="Saving…">
            Save medicine
          </Button>
          <TextLink to="/app/medicines">Cancel</TextLink>
        </div>
      </form>
    </AppShell>
  );
}
