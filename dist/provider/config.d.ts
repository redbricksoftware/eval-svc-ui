import { Locale } from 'date-fns';
export type EvalSvcAuthMode = {
    mode: 'cookie';
} | {
    mode: 'header';
    getHeaders: () => Record<string, string> | Promise<Record<string, string>>;
};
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
export declare function validateEvalSvcConfig(config: EvalSvcConfig): void;
//# sourceMappingURL=config.d.ts.map