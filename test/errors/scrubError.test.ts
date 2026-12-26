import { describe, expect, it } from 'vitest';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { scrubError } from '../../src/errors/scrubError';

describe('scrubError (eval-svc-ui)', () => {
  it('redacts query strings, params, baseURL query, sensitive headers, body, and auth without mutating original', () => {
    const original = new AxiosError(
      'Failed calling eval_mcp_abc123_secret',
      'ERR_BAD_REQUEST',
      {
        baseURL: 'https://eval.example.com?token=s3cr3t',
        url: '/test-cases?apiKey=secret&foo=bar',
        params: { secret: 'q-secret' },
        headers: new AxiosHeaders({
          Authorization: 'Bearer my.secret.jwt',
          'X-Admin-Key': 'tok_admin_xyz',
          Cookie: 'sid=1',
          'Content-Type': 'application/json',
        }),
        data: { anthropicApiKey: 'sk-ant-1234567890' },
        auth: { username: 'u', password: 'p' },
      } as never,
      { raw: true },
      {
        status: 500,
        statusText: 'Internal Server Error',
        headers: { 'Set-Cookie': 'session=secret', 'Content-Type': 'application/json' },
        config: {} as never,
        request: { raw: true },
        data: {},
      },
    );

    const scrubbed = scrubError(original) as AxiosError;
    expect(axios.isAxiosError(scrubbed)).toBe(true);
    expect(scrubbed.message).toBe('Failed calling [redacted]');
    expect(scrubbed.config?.baseURL).toBe('https://eval.example.com?[redacted]');
    expect(scrubbed.config?.url).toBe('/test-cases?[redacted]');
    expect(scrubbed.config?.params).toBe('[redacted]');
    const hdrs = scrubbed.config?.headers as unknown as Record<string, string>;
    expect(hdrs.Authorization).toBe('[redacted]');
    expect(hdrs['X-Admin-Key']).toBe('[redacted]');
    expect(hdrs.Cookie).toBe('[redacted]');
    expect(hdrs['Content-Type']).toBe('application/json');
    expect(scrubbed.config?.data).toBe('[redacted]');
    expect(scrubbed.config?.auth).toBe('[redacted]');
    expect((scrubbed.response?.headers as Record<string, string>)['Set-Cookie']).toBe('[redacted]');
    expect(scrubbed.request).toBeUndefined();
    expect(scrubbed.response?.request).toBeUndefined();

    // Original remains unmutated
    expect(original.message).toContain('eval_mcp_abc123_secret');
  });

  it('scrubs non-axios Error message/stack and strings while leaving clean errors untouched', () => {
    const clean = new Error('network hiccup');
    expect(scrubError(clean)).toBe(clean);

    const dirty = new Error('bad Bearer tok.secret.123');
    const cleaned = scrubError(dirty) as Error;
    expect(cleaned).not.toBe(dirty);
    expect(cleaned.message).toBe('bad Bearer [redacted]');
    expect(cleaned.stack).not.toContain('tok.secret.123');

    expect(scrubError('sk-abcdefghijklmnop and ?token=abc')).toBe('[redacted] and ?token=[redacted]');
  });
});
