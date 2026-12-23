// The light entry for a host's first paint: the provider without the admin console and its
// editor (eval-svc-ui-005-03). `src/index.ts` re-exports it, so the two never drift.
export { EvalSvcProvider } from './EvalSvcProvider';
export type { EvalSvcProviderProps } from './EvalSvcProvider';
export { useEvalSvc } from './evalSvcContext';
export type { EvalSvcConfig, EvalSvcAuthMode } from './config';

// i18n — the EvalSvcProvider auto-registers the English namespace bundle on the
// host's shared i18next instance, so hosts normally need do nothing. These are
// exported for hosts that want to register eagerly (e.g. at i18next init time)
// or add their own locales for the `evalSvc` namespace.
export {
  registerEvalSvcI18n,
  evalSvcEnResources,
  EVAL_SVC_I18N_NS,
} from '../i18n';
