import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgrammaticDiffView } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/ProgrammaticDiffView';

const expectedJson = { customer: 'Acme Corp', amount: 2400 };
const capturedJson = { customer: 'Acme Corp', amount: 2000, extra_field: 'x' };

describe('ProgrammaticDiffView', () => {
  it('renders Expected and Actual pane labels', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={capturedJson}
        diffSummary={null}
      />,
    );
    expect(screen.getByText('Expected')).toBeTruthy();
    expect(screen.getByText('Actual')).toBeTruthy();
  });

  it('renders missing keys when diffSummary has missingKeys', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={{ customer: 'Acme' }}
        diffSummary={{ missingKeys: ['amount'], extraKeys: [], diffPaths: [] }}
      />,
    );
    // "Missing keys:" label (there may be one or more) + "amount" value in the list
    const missingLabels = screen.getAllByText(/Missing keys/i);
    expect(missingLabels.length).toBeGreaterThan(0);
    // The value span "amount" should appear in the diff summary section
    const amountEls = screen.getAllByText(/amount/i);
    expect(amountEls.length).toBeGreaterThan(0);
  });

  it('renders extra keys when diffSummary has extraKeys', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={capturedJson}
        diffSummary={{ missingKeys: [], extraKeys: ['extra_field'], diffPaths: [] }}
      />,
    );
    const extraLabels = screen.getAllByText(/Extra keys/i);
    expect(extraLabels.length).toBeGreaterThan(0);
    const extraFieldEls = screen.getAllByText(/extra_field/);
    expect(extraFieldEls.length).toBeGreaterThan(0);
  });

  it('renders diff paths when diffSummary has diffPaths', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={capturedJson}
        diffSummary={{ missingKeys: [], extraKeys: [], diffPaths: ['amount'] }}
      />,
    );
    const diffLabels = screen.getAllByText(/Value differences/i);
    expect(diffLabels.length).toBeGreaterThan(0);
  });

  it('says when a long list was not compared in full (eval-svc-002-01)', () => {
    const view = (truncated?: true) => (
      <ProgrammaticDiffView
        expectedJson={{ rows: [] }}
        capturedJson={{ rows: [] }}
        diffSummary={{ missingKeys: ['rows[0].sku'], extraKeys: [], diffPaths: ['rows'], truncated }}
      />
    );
    const { rerender } = render(view());
    expect(screen.queryByText(/not compared in full/)).toBeNull();
    rerender(view(true));
    expect(screen.getByText(/not compared in full/)).toBeInTheDocument();
  });

  it('shows no differences message when diffSummary is all empty', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={expectedJson}
        diffSummary={{ missingKeys: [], extraKeys: [], diffPaths: [] }}
      />,
    );
    expect(screen.getByText(/No differences/i)).toBeTruthy();
  });

  // quality: the old substring highlighter matched any line containing the
  // last path segment (e.g. `"zip"`) regardless of depth — a top-level "zip"
  // and a nested address.zip both lit up for a diffPath of `address.zip`.
  it('highlights only the line at the diffPath depth, not same-named keys elsewhere', () => {
    const expected = {
      zip: 'TOPLEVEL',
      address: { zip: 'NESTED' },
    };
    const { container } = render(
      <ProgrammaticDiffView
        expectedJson={expected}
        capturedJson={expected}
        diffSummary={{ missingKeys: [], extraKeys: [], diffPaths: ['address.zip'] }}
      />,
    );
    // Expected pane is the first <pre>.
    const pre = container.querySelector('pre');
    const highlighted = Array.from(pre!.querySelectorAll('span.bg-red-100')).map((el) =>
      el.textContent ?? '',
    );
    // Exactly the nested line is highlighted; the top-level zip is not.
    expect(highlighted.some((t) => t.includes('NESTED'))).toBe(true);
    expect(highlighted.some((t) => t.includes('TOPLEVEL'))).toBe(false);
  });

  it('highlights a top-level diffPath without lighting up a same-named nested key', () => {
    const expected = {
      zip: 'TOPLEVEL',
      address: { zip: 'NESTED' },
    };
    const { container } = render(
      <ProgrammaticDiffView
        expectedJson={expected}
        capturedJson={expected}
        diffSummary={{ missingKeys: [], extraKeys: [], diffPaths: ['zip'] }}
      />,
    );
    const pre = container.querySelector('pre');
    const highlighted = Array.from(pre!.querySelectorAll('span.bg-red-100')).map((el) =>
      el.textContent ?? '',
    );
    expect(highlighted.some((t) => t.includes('TOPLEVEL'))).toBe(true);
    expect(highlighted.some((t) => t.includes('NESTED'))).toBe(false);
  });

  it('does not crash with null diffSummary', () => {
    render(
      <ProgrammaticDiffView
        expectedJson={expectedJson}
        capturedJson={capturedJson}
        diffSummary={null}
      />,
    );
    // Should render both panes without error
    expect(screen.getByLabelText('Expected')).toBeTruthy();
    expect(screen.getByLabelText('Actual')).toBeTruthy();
  });
});
