import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import React from 'react';
import { EvalSvcErrorBoundary } from '../../src/components/shared/EvalSvcErrorBoundary';

function ThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('test render error');
  return <div>all good</div>;
}

describe('EvalSvcErrorBoundary', () => {
  it('renders children when there is no error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <EvalSvcErrorBoundary>
        <ThrowingComponent shouldThrow={false} />
      </EvalSvcErrorBoundary>,
    );
    expect(getByText('all good')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders fallback UI on error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <EvalSvcErrorBoundary>
        <ThrowingComponent shouldThrow={true} />
      </EvalSvcErrorBoundary>,
    );
    expect(getByText(/Eval admin failed to render/)).toBeInTheDocument();
    expect(getByText('test render error')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('reset button clears the error and re-renders children', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // The child's throwing is driven by an external mutable flag the test controls.
    // We flip it to false right before clicking Reset, so the boundary's reset()
    // (which clears its error state and re-renders children) yields the happy path —
    // proving Reset truly cleared the error, not merely that the button existed
    // (03-F4). A previous version of this test only asserted the button was defined.
    const ctl = { shouldThrow: true };
    function ControlledChild() {
      if (ctl.shouldThrow) throw new Error('boom');
      return <div>recovered</div>;
    }

    const { getByRole, getByText, queryByText } = render(
      <EvalSvcErrorBoundary>
        <ControlledChild />
      </EvalSvcErrorBoundary>,
    );

    // Fallback is shown while the boundary holds the error.
    expect(getByText(/Eval admin failed to render/)).toBeInTheDocument();

    // Make the child renderable, then reset.
    ctl.shouldThrow = false;
    fireEvent.click(getByRole('button', { name: /reset/i }));

    // After reset the children re-render and the child no longer throws.
    expect(getByText('recovered')).toBeInTheDocument();
    expect(queryByText(/Eval admin failed to render/)).not.toBeInTheDocument();
    spy.mockRestore();
  });

  // quality (E17): forward render crashes to host telemetry via onError.
  it('calls onError with the error and component stack', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    render(
      <EvalSvcErrorBoundary onError={onError}>
        <ThrowingComponent shouldThrow={true} />
      </EvalSvcErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledTimes(1);
    const [err, info] = onError.mock.calls[0];
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe('test render error');
    expect(info).toHaveProperty('componentStack');
    spy.mockRestore();
  });

  it('a throwing onError does not mask the fallback UI', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <EvalSvcErrorBoundary
        onError={() => {
          throw new Error('telemetry exploded');
        }}
      >
        <ThrowingComponent shouldThrow={true} />
      </EvalSvcErrorBoundary>,
    );
    expect(getByText(/Eval admin failed to render/)).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders translated strings when provided', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText, getByRole } = render(
      <EvalSvcErrorBoundary
        strings={{ heading: 'Erreur de rendu', reset: 'Réinitialiser' }}
      >
        <ThrowingComponent shouldThrow={true} />
      </EvalSvcErrorBoundary>,
    );
    expect(getByText('Erreur de rendu')).toBeInTheDocument();
    expect(getByRole('button', { name: 'Réinitialiser' })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders custom fallback when provided', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <EvalSvcErrorBoundary fallback={(err) => <div>Custom: {err.message}</div>}>
        <ThrowingComponent shouldThrow={true} />
      </EvalSvcErrorBoundary>,
    );
    expect(getByText('Custom: test render error')).toBeInTheDocument();
    spy.mockRestore();
  });
});
