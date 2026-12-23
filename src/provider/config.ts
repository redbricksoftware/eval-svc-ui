import type { Locale } from 'date-fns';

export type EvalSvcAuthMode =
  | { mode: 'cookie' }
  | { mode: 'header'; getHeaders: () => Record<string, string> | Promise<Record<string, string>> };

export interface EvalSvcConfig {
  baseURL: string;
  auth: EvalSvcAuthMode;
  onError?: (err: unknown) => void;
  /**
   * Localization for date/number formatting. When omitted, dates render with
   * the runtime default (date-fns en-US relative strings + the host's
   * `toLocaleString`). Hosts running in another locale pass:
   *   - `dateFnsLocale`: a date-fns `Locale` (e.g. `import { fr } from
   *     'date-fns/locale'`) for relative-time strings ("il y a 3 minutes").
   *   - `intlLocale`: a BCP-47 tag (e.g. `'fr-FR'`) for absolute timestamps.
   * Both are optional and independent.
   */
  dateFnsLocale?: Locale;
  intlLocale?: string;
}

// The prefix too: `new URL` alone also takes "http:host".
function isAbsoluteHttpUrl(value: unknown): boolean {
  return typeof value === 'string' && /^https?:\/\//.test(value) && URL.canParse(value);
}

/**
 * Validate an EvalSvcConfig at provider mount so a malformed config fails
 * loudly up-front instead of lazily on the first request. Throws an Error with
 * a descriptive message; returns nothing on success.
 */
export function validateEvalSvcConfig(config: EvalSvcConfig): void {
  if (!config || typeof config !== 'object') {
    throw new Error('EvalSvcConfig is required');
  }

  // An absolute http(s) URL, or a path from the root of the host's own origin (a host that serves
  // svc under its own address has no other, eval-svc-ui-005-02). "//host" and "/\\host" are other hosts.
  const { baseURL } = config;
  const isRootPath = typeof baseURL === 'string' && /^\/(?![/\\])/.test(baseURL);
  if (!isRootPath && !isAbsoluteHttpUrl(baseURL)) {
    throw new Error(
      `EvalSvcConfig.baseURL must be an absolute http(s) URL or a path that starts with "/", got: ${String(baseURL)}`,
    );
  }

  if (config.auth?.mode === 'header' && typeof config.auth.getHeaders !== 'function') {
    throw new Error("EvalSvcConfig.auth.mode 'header' requires a getHeaders function");
  }
}
