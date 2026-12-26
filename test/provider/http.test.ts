import { describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { createHttpClient } from '../../src/provider/http';
import type { EvalSvcConfig } from '../../src/provider/config';

function makeConfig(overrides: Partial<EvalSvcConfig> = {}): EvalSvcConfig {
  return {
    baseURL: 'https://eval.example.com/v1',
    auth: { mode: 'cookie' },
    ...overrides,
  };
}

describe('createHttpClient', () => {
  it('sets withCredentials=true for cookie mode and false for header mode', () => {
    const cookieClient = createHttpClient(() => makeConfig({ auth: { mode: 'cookie' } }));
    expect(cookieClient.defaults.withCredentials).toBe(true);
    expect(cookieClient.defaults.baseURL).toBe('https://eval.example.com/v1');

    const headerClient = createHttpClient(() =>
      makeConfig({ auth: { mode: 'header', getHeaders: () => ({ Authorization: 'Bearer abc' }) } }),
    );
    expect(headerClient.defaults.withCredentials).toBe(false);
  });

  it('invokes getHeaders fresh on every request in header mode', async () => {
    let n = 0;
    const getHeaders = vi.fn(() => {
      n += 1;
      return { Authorization: `Bearer token-${n}` };
    });
    const client = createHttpClient(() =>
      makeConfig({ auth: { mode: 'header', getHeaders } }),
    );

    const reqHandlers = (client.interceptors.request as unknown as {
      handlers: Array<{ fulfilled: (cfg: InternalAxiosRequestConfig) => Promise<InternalAxiosRequestConfig> }>;
    }).handlers;
    const reqInterceptor = reqHandlers[0]!.fulfilled;

    const r1 = await reqInterceptor({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    const r2 = await reqInterceptor({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    expect(r1.headers.get('Authorization')).toBe('Bearer token-1');
    expect(r2.headers.get('Authorization')).toBe('Bearer token-2');
    expect(getHeaders).toHaveBeenCalledTimes(2);
  });

  it('calls scrubbed onError for 5xx and network/non-axios errors, but not for 4xx AxiosError', async () => {
    const onError = vi.fn();
    const client = createHttpClient(() => makeConfig({ onError }));

    const resHandlers = (client.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<never> }>;
    }).handlers;
    const errInterceptor = resHandlers[0]!.rejected;

    // 401 and 403 and 422 do not trigger onError
    for (const status of [401, 403, 422]) {
      const err4xx = new AxiosError('client err', 'ERR_BAD_REQUEST', undefined, undefined, {
        status,
        statusText: 'Bad',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {},
      });
      await expect(errInterceptor(err4xx)).rejects.toBe(err4xx);
    }
    expect(onError).not.toHaveBeenCalled();

    // 503 triggers scrubbed onError
    const err503 = new AxiosError('boom', 'ERR_BAD_RESPONSE', {
      headers: new AxiosHeaders({ Authorization: 'Bearer sk-secret-1234567890123456' }),
    }, undefined, {
      status: 503,
      statusText: 'Unavailable',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {},
    });
    await expect(errInterceptor(err503)).rejects.toBe(err503);
    expect(onError).toHaveBeenCalledTimes(1);

    // Non-Axios error with a spoofed response.status=400 is still treated as unknown (undefined) and triggers onError
    const spoofed = Object.assign(new Error('not axios'), { response: { status: 400 } });
    await expect(errInterceptor(spoofed)).rejects.toBe(spoofed);
    expect(onError).toHaveBeenCalledTimes(2);
  });
});
