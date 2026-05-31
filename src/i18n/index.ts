import i18next from 'i18next';
import enBundle from './evalSvc.en.json';

/**
 * The i18next namespace this component library registers its strings under.
 * Components call `useTranslation(EVAL_SVC_I18N_NS)` and key into this bundle.
 */
export const EVAL_SVC_I18N_NS = 'evalSvc';

/**
 * English (default/fallback) resource bundle for the evalSvc namespace. Exported
 * so the host app (`web/`) can pre-register it at i18next init time if it
 * prefers eager registration over the provider-driven path below — and so tests
 * can seed a bare i18next instance with it.
 */
export const evalSvcEnResources = enBundle;

/**
 * Register the evalSvc namespace bundle on the host's i18next instance.
 *
 * eval-svc-ui is a COMPONENT LIBRARY: it does NOT own / initialize an i18next
 * instance (`react-i18next` is a peerDependency). The host (`web/`) initializes
 * the singleton i18next via `initReactI18next` before first render; we attach
 * our namespace to whatever instance is passed (defaulting to the shared
 * `i18next` singleton that `react-i18next`'s `useTranslation` reads from).
 *
 * Idempotent + non-destructive: `addResourceBundle(lng, ns, res, deep=true,
 * overwrite=false)` deep-merges and never clobbers host-provided overrides, so
 * calling this on every provider mount is safe. Only the English bundle is
 * shipped here; the host supplies any additional locales for the `evalSvc`
 * namespace (mirroring how `web/` adds per-locale bundles for its own
 * namespaces).
 */
export function registerEvalSvcI18n(instance: typeof i18next = i18next): void {
  instance.addResourceBundle(
    'en',
    EVAL_SVC_I18N_NS,
    evalSvcEnResources,
    true,
    false,
  );
}
