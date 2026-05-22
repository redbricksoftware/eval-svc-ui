import axios, { AxiosInstance } from 'axios';
import { EvalSvcConfig } from './config';

export function createHttpClient(config: EvalSvcConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    withCredentials: config.auth.mode === 'cookie',
    timeout: 15_000,
  });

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
