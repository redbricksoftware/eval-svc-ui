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

/**
 * Validate an EvalSvcConfig at provider mount so a malformed config fails
 * loudly up-front instead of lazily on the first request. Throws an Error with
 * a descriptive message; returns nothing on success.
 */
export function validateEvalSvcConfig(config: EvalSvcConfig): void {
  if (!config || typeof config !== 'object') {
    throw new Error('EvalSvcConfig is required');
  }

  // baseURL must be an absolute http(s) URL — a relative path silently breaks
  // server-side rendering and cross-origin auth assumptions.
  //
  // Type check first: the most common mistake is omitting baseURL entirely (or
  // passing a non-string), which would otherwise throw a raw
  // `TypeError: Cannot read properties of undefined (reading 'startsWith')` and
  // defeat the fail-loud contract (finding 03-F1).
  if (typeof config.baseURL !== 'string') {
    throw new Error(
      `EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`,
    );
  }

  // String check next: in jsdom/Node, `new URL('/api', 'http://localhost')` would
  // succeed and produce `http:` protocol, masking the relative-path problem.
  // The explicit startsWith guard is environment-agnostic and fires before URL
  // parsing, so jsdom test environments cannot smuggle a relative URL through.
  if (
    !config.baseURL.startsWith('http://') &&
    !config.baseURL.startsWith('https://')
  ) {
    throw new Error(
      `EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`,
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(config.baseURL);
  } catch {
    throw new Error(
      `EvalSvcConfig.baseURL must be an absolute http(s) URL, got: ${String(config.baseURL)}`,
    );
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `EvalSvcConfig.baseURL must use http or https, got protocol: ${parsed.protocol}`,
    );
  }

  if (config.auth?.mode === 'header' && typeof config.auth.getHeaders !== 'function') {
    throw new Error("EvalSvcConfig.auth.mode 'header' requires a getHeaders function");
  }
}
