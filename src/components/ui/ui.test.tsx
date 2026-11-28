import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ErrorAlert } from './Alert.tsx';
import { Badge } from './Badge.tsx';
import { Button, ButtonLink } from './Button.tsx';
import { Checkbox } from './Checkbox.tsx';
import { Dialog } from './Dialog.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Field, Input, Select } from './Field.tsx';
import { PageHeader } from './PageHeader.tsx';
import { Panel } from './Panel.tsx';
import { Skeleton, SkeletonList } from './Skeleton.tsx';
import { TextLink } from './TextLink.tsx';
import { Toast } from './Toast.tsx';

describe('Button', () => {
  it('is a type="button" by default and runs onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save medicine</Button>);
    const button = screen.getByRole('button', { name: 'Save medicine' });
    expect(button).toHaveAttribute('type', 'button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('while loading: shows the loading text, is busy and cannot be clicked', () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingText="Saving…" onClick={onClick}>
        Save medicine
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Saving…' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps a 44 px tap target in both sizes', () => {
    render(
      <>
        <Button>Big</Button>
        <Button size="sm">Small</Button>
      </>,
    );
    for (const name of ['Big', 'Small']) {
      expect(screen.getByRole('button', { name })).toHaveClass('min-h-11');
    }
  });

  it('ButtonLink and TextLink are real links', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/app">Open checklist</ButtonLink>
        <TextLink to="/about">About</TextLink>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('link', { name: 'Open checklist' }),
    ).toHaveAttribute('href', '/app');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/about',
    );
  });
});

describe('Field, Input and Select', () => {
  it('links the label, hint and error to the input', () => {
    render(
      <Field
        id="dose"
        label="Dose"
        hint="For example: 1 tablet"
        error="Enter the dose."
      >
        {(aria) => <Input {...aria} />}
      </Field>,
    );
    const input = screen.getByLabelText('Dose');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'dose-hint dose-error');
    expect(input).toHaveAccessibleDescription(
      'For example: 1 tablet Enter the dose.',
    );
  });

  it('has no aria-invalid or description when there is no hint or error', () => {
    render(
      <Field id="name" label="Medicine name">
        {(aria) => <Input {...aria} />}
      </Field>,
    );
    const input = screen.getByLabelText('Medicine name');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('Select is a labelled native select', () => {
    render(
      <>
        <label htmlFor="when">When</label>
        <Select id="when" defaultValue="evening">
          <option value="morning">Morning</option>
          <option value="evening">Evening</option>
        </Select>
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'When' })).toHaveValue(
      'evening',
    );
  });
});

describe('Checkbox', () => {
  it('is a native checkbox whose name comes only from its label', () => {
    const onChange = vi.fn();
    render(
      <>
        <Checkbox id="c" onChange={onChange} />
        <label htmlFor="c">08:00 Medicine A</label>
      </>,
    );
    const box = screen.getByRole('checkbox', { name: '08:00 Medicine A' });
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledOnce();
  });
});

describe('Dialog', () => {
  it('shows the title and actions when open, nothing when closed', () => {
    const { rerender } = render(
      <Dialog
        open={false}
        onClose={() => {}}
        title="Delete medicine?"
        actions={<Button>Cancel</Button>}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(
      <Dialog
        open
        onClose={() => {}}
        title="Delete medicine?"
        actions={<Button>Cancel</Button>}
      >
        Its ticks will be deleted too.
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete medicine?' });
    expect(dialog).toHaveTextContent('Its ticks will be deleted too.');
  });

  it('Escape (cancel) asks the parent to close it', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Delete medicine?" actions={null} />,
    );
    fireEvent(
      screen.getByRole('dialog'),
      new Event('cancel', { cancelable: true }),
    );
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the message, closes by button and hides itself after a while', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <Toast message="Medicine saved." onDismiss={onDismiss} duration={1000} />,
    );
    expect(screen.getByText('Medicine saved.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close message' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    rerender(<Toast message="" onDismiss={onDismiss} />);
    expect(screen.queryByText('Medicine saved.')).toBeNull();
  });
});

describe('Small pieces', () => {
  it('ErrorAlert is announced as an alert', () => {
    render(<ErrorAlert>Could not save.</ErrorAlert>);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save.');
  });

  it('PageHeader renders one h1, focusable when given an id', () => {
    render(
      <PageHeader
        title="My medicines"
        titleId="h"
        description="Three medicines"
      />,
    );
    const h1 = screen.getByRole('heading', { level: 1, name: 'My medicines' });
    expect(h1).toHaveAttribute('tabindex', '-1');
    expect(screen.getByText('Three medicines')).toBeInTheDocument();
  });

  it('EmptyState shows the title, text and next step', () => {
    render(
      <EmptyState
        title="No medicines yet."
        action={<Button>Add a medicine</Button>}
      >
        Add your first one.
      </EmptyState>,
    );
    expect(screen.getByText('No medicines yet.')).toBeInTheDocument();
    expect(screen.getByText('Add your first one.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add a medicine' }),
    ).toBeInTheDocument();
  });

  it('Skeletons are hidden from screen readers', () => {
    const { container } = render(
      <>
        <Skeleton />
        <SkeletonList rows={2} />
      </>,
    );
    const hidden = container.querySelectorAll('[aria-hidden="true"]');
    expect(hidden.length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('Badge and Panel render their content', () => {
    render(
      <Panel tone="taken">
        <Badge tone="taken">Taken at 08:04</Badge>
      </Panel>,
    );
    expect(screen.getByText('Taken at 08:04')).toBeInTheDocument();
  });
});
