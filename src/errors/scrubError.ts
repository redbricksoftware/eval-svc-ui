import axios from 'axios';

const REDACTED = '[redacted]';

/**
 * Header names whose values may carry the caller's credentials. In `header` auth
 * mode the request interceptor (provider/http.ts) injects the host-supplied auth
 * header onto every request, and cookies / API keys can ride along too. Matched
 * case-insensitively.
 */
const SENSITIVE_HEADERS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-access-token',
  'x-api-key',
  'x-auth-token',
]);

function redactHeaders(headers: unknown): unknown {
  if (!headers || typeof headers !== 'object') return headers;
  const source = headers as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    out[key] = SENSITIVE_HEADERS.has(key.toLowerCase()) ? REDACTED : source[key];
  }
  return out;
}

function redactConfig(config: unknown): unknown {
  if (!config || typeof config !== 'object') return config;
  const c = config as Record<string, unknown>;
  return {
    ...c,
    headers: redactHeaders(c.headers),
    // The request body can carry sensitive values; drop it wholesale rather than
    // trying to introspect which fields are sensitive.
    data: c.data === undefined ? undefined : REDACTED,
    // HTTP basic-auth credentials.
    auth: c.auth === undefined ? undefined : REDACTED,
  };
}

/**
 * Return a structural clone of an error whose credential-bearing fields
 * (injected request headers, request body, HTTP basic-auth) are redacted, so it
 * is safe to hand to a host `onError` sink that may serialize it to logs or
 * telemetry (Sentry, Datadog, console). Non-axios rejections are returned
 * unchanged — they never carry credentials this library injected.
 *
 * The original error is NOT mutated: call sites still reject and read the raw
 * error via parseEvalSvcError; only the copy handed to `onError` is scrubbed.
 */
export function scrubError(err: unknown): unknown {
  if (!axios.isAxiosError(err)) return err;

  // Preserve the prototype so `axios.isAxiosError(scrubbed)` / `instanceof` stay
  // true for hosts that branch on them; then override the sensitive own props.
  const scrubbed: Record<string, unknown> = Object.assign(
    Object.create(Object.getPrototypeOf(err) as object | null),
    err,
  );

  scrubbed.config = redactConfig(err.config);
  if (err.response) {
    scrubbed.response = {
      ...err.response,
      // response.config carries the same injected request headers / body.
      config: redactConfig(err.response.config),
      // The raw platform request object can reference the sent headers.
      request: undefined,
    };
  }
  // Drop the raw XHR / http.ClientRequest; it can expose the sent headers.
  scrubbed.request = undefined;

  return scrubbed;
}
