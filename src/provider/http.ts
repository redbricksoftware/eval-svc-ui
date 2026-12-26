import type { AxiosInstance } from 'axios';
import axios from 'axios';
import type { EvalSvcConfig } from './config';
import { scrubError } from '../errors/scrubError';

export function createHttpClient(getConfig: () => EvalSvcConfig): AxiosInstance {
  // baseURL + withCredentials are fixed at creation time: the provider rebuilds
  // the client whenever baseURL/auth-mode change. Everything else (onError,
  // getHeaders) is read LIVE from getConfig() at call time so a host swapping a
  // callback at the same baseURL/mode takes effect without a client rebuild.
  const initial = getConfig();
  const client = axios.create({
    baseURL: initial.baseURL,
    withCredentials: initial.auth.mode === 'cookie',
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
    const auth = getConfig().auth;
    if (auth.mode === 'header') {
      const headers = await auth.getHeaders();
      for (const [k, v] of Object.entries(headers)) {
        req.headers.set(k, v);
      }
    }
    return req;
  });

  client.interceptors.response.use(
    (res) => res,
    (err) => {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      // 401 bubbles unchanged so the host's session refresh interceptor handles it.
      // 403 is handled in components via NotAuthorized — bubble too.
      // 4xx domain errors handled by parseEvalSvcError at the call site.
      // 5xx / network calls onError so the host can toast.
      if (status === undefined || status >= 500) {
        // Scrub credential-bearing fields (injected bearer header, request body)
        // before handing the error to the host sink, which may log/telemeter it.
        // The raw error is still rejected to the call site for parseEvalSvcError.
        getConfig().onError?.(scrubError(err));
      }
      return Promise.reject(err);
    },
  );

  return client;
}
