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
  'x-admin-key',
  'x-api-key',
  'x-auth-token',
]);

const SECRET_TEXT_PATTERNS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bBearer\s+\S+/gi, replacement: `Bearer ${REDACTED}` },
  { pattern: /\btok_admin_[A-Za-z0-9_-]+/g, replacement: REDACTED },
  { pattern: /\btok_live_[A-Za-z0-9_-]+/g, replacement: REDACTED },
  { pattern: /\beval_mcp_[A-Za-z0-9_-]+/g, replacement: REDACTED },
  { pattern: /\bsk-[A-Za-z0-9_-]{8,}/g, replacement: REDACTED },
  { pattern: /([?&](?:api_?key|token|secret|auth|signature|password)=)[^&\s#]+/gi, replacement: `$1${REDACTED}` },
];

function scrubText(value: string): string {
  let out = value;
  for (const { pattern, replacement } of SECRET_TEXT_PATTERNS) {
    pattern.lastIndex = 0;
    out = out.replace(pattern, replacement);
  }
  return out;
}

function stripQueryString(url: unknown): unknown {
  if (typeof url !== 'string') return url;
  const q = url.indexOf('?');
  const cleaned = q === -1 ? url : `${url.slice(0, q)}?${REDACTED}`;
  return scrubText(cleaned);
}

function redactHeaders(headers: unknown): unknown {
  if (!headers || typeof headers !== 'object') return headers;
  const maybeHeaders = headers as { toJSON?: () => Record<string, unknown> };
  const source: Record<string, unknown> =
    typeof maybeHeaders.toJSON === 'function'
      ? maybeHeaders.toJSON()
      : (headers as Record<string, unknown>);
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
    baseURL: stripQueryString(c.baseURL),
    url: stripQueryString(c.url),
    params: c.params === undefined ? undefined : REDACTED,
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
 * (injected request headers, request body, query params, HTTP basic-auth,
 * and token patterns in message/stack) are redacted, so it is safe to hand
 * to a host `onError` sink that may serialize it to logs or telemetry.
 *
 * The original error is NOT mutated: call sites still reject and read the raw
 * error via parseEvalSvcError; only the copy handed to `onError` is scrubbed.
 */
export function scrubError(err: unknown): unknown {
  if (typeof err === 'string') return scrubText(err);

  if (!axios.isAxiosError(err)) {
    if (err instanceof Error) {
      const nextMsg = scrubText(err.message);
      const nextStack = typeof err.stack === 'string' ? scrubText(err.stack) : err.stack;
      if (nextMsg === err.message && nextStack === err.stack) return err;
      const cloned = Object.assign(
        Object.create(Object.getPrototypeOf(err) as object | null),
        err,
      ) as Error;
      cloned.message = nextMsg;
      if (typeof nextStack === 'string') cloned.stack = nextStack;
      return cloned;
    }
    return err;
  }

  // Preserve the prototype so `axios.isAxiosError(scrubbed)` / `instanceof` stay
  // true for hosts that branch on them; then override the sensitive own props.
  const scrubbed: Record<string, unknown> = Object.assign(
    Object.create(Object.getPrototypeOf(err) as object | null),
    err,
  );

  scrubbed.message = scrubText(err.message);
  if (typeof err.stack === 'string') {
    scrubbed.stack = scrubText(err.stack);
  }
  scrubbed.config = redactConfig(err.config);
  if (err.response) {
    scrubbed.response = {
      ...err.response,
      headers: redactHeaders(err.response.headers),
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
