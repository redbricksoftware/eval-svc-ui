export const evalSvcUiVersion: string = __EVAL_SVC_UI_VERSION__;

export { EvalSvcProvider } from './provider/EvalSvcProvider';
export type { EvalSvcProviderProps } from './provider/EvalSvcProvider';
export { useEvalSvc } from './provider/evalSvcContext';
export type { EvalSvcConfig, EvalSvcAuthMode } from './provider/config';

export { parseEvalSvcError } from './errors/parseEvalSvcError';
export type { EvalSvcError } from './errors/parseEvalSvcError';

// i18n — the EvalSvcProvider auto-registers the English namespace bundle on the
// host's shared i18next instance, so hosts normally need do nothing. These are
// exported for hosts that want to register eagerly (e.g. at i18next init time)
// or add their own locales for the `evalSvc` namespace.
export {
  registerEvalSvcI18n,
  evalSvcEnResources,
  EVAL_SVC_I18N_NS,
} from './i18n';

export { JsonEditor } from './components/shared/JsonEditor';
export { EvalSvcErrorBoundary } from './components/shared/EvalSvcErrorBoundary';
export { NotAuthorized } from './components/shared/NotAuthorized';

// Hooks — re-exported for consumers that want to compose their own UI. The
// curated list lives in ./hooks (the slim hooks-only entry); index re-exports
// it so `@kineticflux/eval-svc-ui` and `@kineticflux/eval-svc-ui/hooks` never
// drift and neither leaks internal symbols via `export *`.
// Note: `useSaveAndRun` was removed in this version — it was dead code with no
// internal callers and no partial-error handling. Use `useUpdateTestCase` +
// `useRerunRun` separately (the pattern used by `TestCaseEditor`).
export * from './hooks';

// Phase 3 — admin console + pages
export { EvalAdminConsole } from './components/admin/EvalAdminConsole';
export type { EvalAdminConsoleProps } from './components/admin/EvalAdminConsole';

// ─── Top-level pages ──────────────────────────────────────────────────────────
// The public component surface is the set of page-level entry points a host
// app actually mounts. The field-level building blocks they compose
// (EvalTypePicker, ExpectedJsonField, ModelResultRow, ProgrammaticDiffView,
// RunResultsView, TestCasesTable, LastResultBadge, …) are intentionally NOT
// exported: they are internal composition detail whose props churn freely, and
// exporting them turned every refactor into a public-API change. A consumer
// needing a sub-view should mount the page (or the relevant tab) and let it
// compose its own children.

export { TestCasesListPage } from './components/admin/TestCases/TestCasesListPage';
export type { TestCasesListPageProps } from './components/admin/TestCases/TestCasesListPage';

// Test case detail — shell + tabs (EditorTab/ResultsTab/HistoryTab are aliased in their index files)
export { TestCaseDetailPage } from './components/admin/TestCaseDetail/TestCaseDetailPage';
export type { TestCaseDetailPageProps } from './components/admin/TestCaseDetail/TestCaseDetailPage';
export { EditorTab } from './components/admin/TestCaseDetail/EditorTab';
export { ResultsTab } from './components/admin/TestCaseDetail/ResultsTab';
export { HistoryTab } from './components/admin/TestCaseDetail/HistoryTab';

// Validation helpers — reusable pure logic (not a component), safe to expose.
export {
  testCaseEditSchema,
  evalTypeRequiresJudge,
  evalTypeRequiresExpectedJson,
  evalTypeIsProgrammaticOnly,
} from './components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';
export type { TestCaseEditForm } from './components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

// Settings
export { SettingsPage } from './components/admin/Settings/SettingsPage';
