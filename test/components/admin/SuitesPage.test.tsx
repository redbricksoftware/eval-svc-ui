import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper } from '../../test-utils';
import { SuitesPage } from '../../../src/components/admin/Suites/SuitesPage';

describe('SuitesPage', () => {
  it('discovers tags from test cases and displays suite summary metrics', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({
          items: [
            { id: 'tc1', name: 'A', tags: ['smoke', 'billing'] },
            { id: 'tc2', name: 'B', tags: ['smoke'] },
          ],
          nextCursor: null,
        }),
      ),
      http.get('http://test.local/api/suites/summary', ({ request }) => {
        const tag = new URL(request.url).searchParams.get('tag');
        if (tag === 'billing') {
          return HttpResponse.json({
            tag: 'billing',
            testCaseCount: 1,
            latestRunCount: 0,
            models: [],
          });
        }
        return HttpResponse.json({
          tag: 'smoke',
          testCaseCount: 2,
          latestRunCount: 2,
          models: [
            {
              provider: 'ANTHROPIC',
              modelId: 'claude-sonnet-4-6',
              totalCells: 2,
              passedCells: 2,
              failedCells: 0,
              erroredCells: 0,
              passRate: 1,
              errorRate: 0,
              avgLatencyMs: 842.6,
              totalCostUsd: 0.0123,
            },
          ],
        });
      }),
    );

    render(<SuitesPage />, { wrapper: makeWrapper() });
    await userEvent.click(await screen.findByRole('button', { name: 'smoke' }));
    expect(await screen.findByText('ANTHROPIC/claude-sonnet-4-6')).toBeInTheDocument();
    expect(screen.getByText('100.0%')).toBeInTheDocument();
    expect(screen.getByText('843ms')).toBeInTheDocument();
    expect(screen.getByText('$0.0123')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'billing' }));
    expect(await screen.findByText(/No runs found for tag "billing"/i)).toBeInTheDocument();
  });

  it('supports manual tag lookup and shows empty/error states', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get('http://test.local/api/suites/summary', () =>
        HttpResponse.json({ message: 'err' }, { status: 500 }),
      ),
    );

    render(<SuitesPage />, { wrapper: makeWrapper() });
    expect(await screen.findByText(/No tagged test cases yet/i)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/suite tag/i), 'nightly');
    await userEvent.click(screen.getByRole('button', { name: /load summary/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/couldn't load suite summary/i));
  });
});
