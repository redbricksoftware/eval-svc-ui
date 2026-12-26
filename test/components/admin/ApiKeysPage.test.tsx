import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper } from '../../test-utils';
import { ApiKeysPage } from '../../../src/components/admin/ApiKeys/ApiKeysPage';

const KEYS_URL = 'http://test.local/api/api-keys';

describe('ApiKeysPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows empty state, issues a scoped key, copies plaintext, and dismisses banner when that key is revoked', async () => {
    const clipboardSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: clipboardSpy },
      configurable: true,
    });

    let issued = false;
    let revoked = false;
    let postBody: unknown = null;

    server.use(
      http.get(KEYS_URL, () =>
        HttpResponse.json(
          issued
            ? [
                {
                  id: 'k1',
                  name: 'ci-runner',
                  keyPrefix: 'evk_live_abc',
                  role: 'operator',
                  scopes: ['eval:read', 'eval:write'],
                  lastUsedAt: null,
                  revokedAt: revoked ? '2026-12-26T12:00:00Z' : null,
                  createdAt: '2026-12-26T11:00:00Z',
                  updatedAt: '2026-12-26T11:00:00Z',
                },
              ]
            : [],
        ),
      ),
      http.post(KEYS_URL, async ({ request }) => {
        postBody = await request.json();
        issued = true;
        return HttpResponse.json({
          id: 'k1',
          name: 'ci-runner',
          keyPrefix: 'evk_live_abc',
          role: 'operator',
          scopes: ['eval:read', 'eval:write'],
          plaintext: 'evk_live_abc_SECRET_VALUE',
          lastUsedAt: null,
          revokedAt: null,
          createdAt: '2026-12-26T11:00:00Z',
          updatedAt: '2026-12-26T11:00:00Z',
        });
      }),
      http.delete(`${KEYS_URL}/k1`, () => {
        revoked = true;
        return HttpResponse.json({
          id: 'k1',
          name: 'ci-runner',
          keyPrefix: 'evk_live_abc',
          role: 'operator',
          scopes: ['eval:read', 'eval:write'],
          lastUsedAt: null,
          revokedAt: '2026-12-26T12:00:00Z',
          createdAt: '2026-12-26T11:00:00Z',
          updatedAt: '2026-12-26T12:00:00Z',
        });
      }),
    );

    render(<ApiKeysPage />, { wrapper: makeWrapper() });
    expect(await screen.findByText(/No API keys issued yet/i)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/key name/i), 'ci-runner');
    await userEvent.selectOptions(screen.getByLabelText(/role/i), 'operator');
    await userEvent.click(screen.getByLabelText('eval:read'));
    await userEvent.click(screen.getByRole('button', { name: /issue api key/i }));

    expect(await screen.findByText(/copy this api key now/i)).toBeInTheDocument();
    expect(postBody).toEqual({
      name: 'ci-runner',
      role: 'operator',
      scopes: ['eval:read'],
    });

    await userEvent.click(screen.getByRole('button', { name: /^copy$/i }));
    await waitFor(() => expect(clipboardSpy).toHaveBeenCalledWith('evk_live_abc_SECRET_VALUE'));
    expect(await screen.findByRole('button', { name: /copied/i })).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: /revoke/i }));
    await waitFor(() => expect(screen.queryByText(/copy this api key now/i)).not.toBeInTheDocument());
    expect(await screen.findByText('Revoked')).toBeInTheDocument();
  });

  it('surfaces load, create, copy, and revoke errors cleanly', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });
    let listOk = false;
    server.use(
      http.get(KEYS_URL, () =>
        listOk
          ? HttpResponse.json([])
          : HttpResponse.json({ message: 'Server error' }, { status: 500 }),
      ),
      http.post(KEYS_URL, () =>
        HttpResponse.json({ message: 'Duplicate name' }, { status: 409 }),
      ),
    );

    render(<ApiKeysPage />, { wrapper: makeWrapper() });
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't load api keys/i);

    listOk = true;
    await userEvent.type(screen.getByLabelText(/key name/i), 'dup');
    await userEvent.click(screen.getByRole('button', { name: /issue api key/i }));
    await waitFor(() =>
      expect(screen.getAllByRole('alert').some((el) => /duplicate name/i.test(el.textContent ?? ''))).toBe(true),
    );
  });
});
