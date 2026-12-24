import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper } from '../../../../test-utils';
import { RunHistoryTable } from '../../../../../src/components/admin/TestCaseDetail/HistoryTab/RunHistoryTable';
import { EvalRunStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-status.enum';
import { baseUrl } from '../../../../msw-handlers';
import { fr } from 'date-fns/locale';
import { TEST_CONFIG } from '../../../../test-utils';

const TEST_CASE_ID = 'tc-123';

const mockRuns = [
  {
    id: 'run-1',
    testCaseId: TEST_CASE_ID,
    testCaseSnapshot: {},
    kind: 'MANUAL',
    triggeredByUserId: 'user-1',
    status: EvalRunStatusENUM.COMPLETED,
    totalCells: 2,
    completedCells: 2,
    passedCells: 2,
    failedCells: 0,
    erroredCells: 0,
    totalCostUsd: 0.0048,
    startedAt: '2026-05-22T09:00:00Z',
    completedAt: '2026-05-22T09:01:00Z',
    createdAt: '2026-05-22T09:00:00Z',
  },
  {
    id: 'run-2',
    testCaseId: TEST_CASE_ID,
    testCaseSnapshot: {},
    kind: 'MANUAL',
    triggeredByUserId: null,
    status: EvalRunStatusENUM.FAILED,
    totalCells: 2,
    completedCells: 2,
    passedCells: 0,
    failedCells: 2,
    erroredCells: 0,
    totalCostUsd: 0.0022,
    startedAt: '2026-05-22T08:00:00Z',
    completedAt: '2026-05-22T08:01:00Z',
    createdAt: '2026-05-22T08:00:00Z',
  },
];

describe('RunHistoryTable', () => {
  it('renders a row for each run', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: mockRuns, nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      // Two rows should be present — identified by status pills
      const completedPills = screen.getAllByText('Completed');
      expect(completedPills).toHaveLength(1);
      const failedPills = screen.getAllByText('Failed');
      expect(failedPills).toHaveLength(1);
    });
  });

  it('shows empty state when no runs', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText(/No runs yet/i)).toBeTruthy();
    });
  });

  it('calls onSelectRun with runId when row is clicked', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: mockRuns, nextCursor: null }),
      ),
    );
    const onSelectRun = vi.fn();
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={onSelectRun} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      const rows = screen.getAllByRole('row');
      // rows[0] is header, rows[1] is first data row
      fireEvent.click(rows[1]);
    });
    expect(onSelectRun).toHaveBeenCalledWith('run-1');
  });

  it('renders cost for each run', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [mockRuns[0]], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText('$0.0048')).toBeTruthy();
    });
  });

  it('renders passed/total counts', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [mockRuns[0]], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText('2')).toBeTruthy(); // passedCells
    });
  });

  it('renders triggeredBy user truncated with tooltip', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [mockRuns[0]], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      // UUID is truncated to 8 chars + ellipsis in an <abbr> with full value as title
      const abbr = screen.getByTitle('user-1');
      expect(abbr.tagName.toLowerCase()).toBe('abbr');
      // "user-1" is 6 chars, within the 8-char truncation window
      expect(abbr.textContent).toContain('user-1');
    });
  });

  it('renders System for null triggeredBy', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [mockRuns[1]], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      // Null triggeredByUserId renders the i18n fallback "System"
      expect(screen.getByText('System')).toBeTruthy();
    });
  });

  it('renders relative time using the configured date-fns locale', async () => {
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [mockRuns[0]], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      {
        wrapper: makeWrapper({
          config: { ...TEST_CONFIG, dateFnsLocale: fr, intlLocale: 'fr-FR' },
        }),
      },
    );
    await waitFor(() => {
      // French relative-time strings start with "il y a" (ago).
      expect(screen.getByText(/il y a/i)).toBeTruthy();
    });
  });

  it('renders an em-dash (not "Invalid Date") for a malformed startedAt', async () => {
    // new Date('not-a-date') is an Invalid Date — toLocaleString would render the
    // literal 'Invalid Date' without the up-front NaN guard (finding 01-F2).
    const badRun = { ...mockRuns[0], id: 'run-bad', startedAt: 'not-a-date' };
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, () =>
        HttpResponse.json({ items: [badRun], nextCursor: null }),
      ),
    );
    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      // The status pill proves the row rendered.
      expect(screen.getByText('Completed')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Invalid Date/)).toBeNull();
    // The <time> cell shows the em-dash placeholder instead.
    const timeCell = document.querySelector('time');
    expect(timeCell?.textContent).toBe('—');
  });

  it('shows Load more button when nextCursor is present and fetches next page on click', async () => {
    // First page returns a cursor; second page returns null cursor
    const secondRun = {
      ...mockRuns[1],
      id: 'run-3',
    };
    server.use(
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs`, ({ request }) => {
        const url = new URL(request.url);
        const cursor = url.searchParams.get('cursor');
        if (!cursor) {
          return HttpResponse.json({ items: [mockRuns[0]], nextCursor: 'cursor-page-2' });
        }
        return HttpResponse.json({ items: [secondRun], nextCursor: null });
      }),
    );

    render(
      <RunHistoryTable testCaseId={TEST_CASE_ID} onSelectRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    // First page loaded — Load more button should appear
    await waitFor(() => {
      expect(screen.getByText('Load more')).toBeTruthy();
    });

    // Click Load more
    fireEvent.click(screen.getByText('Load more'));

    // Both pages now rendered
    await waitFor(() => {
      expect(screen.getAllByRole('row').length).toBe(3); // header + 2 data rows
    });

    // Load more button gone after last page
    expect(screen.queryByText('Load more')).toBeNull();
  });
});
