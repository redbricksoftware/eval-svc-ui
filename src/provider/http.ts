import type { AxiosInstance } from 'axios';
import axios from 'axios';
import type { EvalSvcConfig } from './config';

export function createHttpClient(config: EvalSvcConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    withCredentials: config.auth.mode === 'cookie',
    timeout: 15_000,
  });

  // Header-mode auth: resolve fresh headers on EVERY request, intentionally
  // uncached. `getHeaders` is the host app's hook for supplying a current
  // bearer token; the host owns token lifetime (refresh, rotation, expiry) and
  // is expected to return the live value cheaply (typically a synchronous read
  // of an in-memory access token). Caching here with a TTL would risk sending a
  // stale/expired token after the host rotates it — re-introducing the exact
  // 401-storm the host's own refresh logic exists to prevent. If a host's
  // getHeaders is genuinely expensive, memoization belongs in THAT closure
  // (where invalidation-on-refresh is known), not in this interceptor.
  client.interceptors.request.use(async (req) => {
    if (config.auth.mode === 'header') {
      const headers = await config.auth.getHeaders();
      for (const [k, v] of Object.entries(headers)) {
        req.headers.set(k, v);
      }
    }
    return req;
  });

  client.interceptors.response.use(
    (res) => res,
    (err) => {
      const status = err?.response?.status;
      // 401 bubbles unchanged so the host's session refresh interceptor handles it.
      // 403 is handled in components via NotAuthorized — bubble too.
      // 4xx domain errors handled by parseEvalSvcError at the call site.
      // 5xx / network calls onError so the host can toast.
      if (status === undefined || status >= 500) {
        config.onError?.(err);
      }
      return Promise.reject(err);
    },
  );

  return client;
}
