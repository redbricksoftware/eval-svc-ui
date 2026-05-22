export const evalSvcUiVersion = '0.1.0';

export { EvalSvcProvider, useEvalSvc } from './provider/EvalSvcProvider';
export type { EvalSvcProviderProps } from './provider/EvalSvcProvider';
export type { EvalSvcConfig, EvalSvcAuthMode } from './provider/config';

export { parseEvalSvcError } from './errors/parseEvalSvcError';
export type { EvalSvcError } from './errors/parseEvalSvcError';

export { JsonEditor } from './components/shared/JsonEditor';
export { EvalSvcErrorBoundary } from './components/shared/EvalSvcErrorBoundary';
export { NotAuthorized } from './components/shared/NotAuthorized';

// Hooks re-exported for convenience — both
//   import { useFoo } from '@kineticflux/eval-svc-ui'
// and
//   import { useFoo } from '@kineticflux/eval-svc-ui/hooks'
// work.
export * from './hooks/cacheKeys';
export * from './hooks/useTestCases';
export * from './hooks/useTestCase';
export * from './hooks/useCreateTestCase';
export * from './hooks/useUpdateTestCase';
export * from './hooks/useDeleteTestCase';
export * from './hooks/useCloneTestCase';
export * from './hooks/useSaveAndRun';
export * from './hooks/useRun';
export * from './hooks/useRunCells';
export * from './hooks/useRunHistory';
export * from './hooks/useLatestRunForTestCase';
export * from './hooks/useRerunCell';
export * from './hooks/useRerunRun';
export * from './hooks/useCatalogModels';
export * from './hooks/useRunEventsSse';
export * from './hooks/useEvalSettings';

// Phase 3 — admin console + pages
export { EvalAdminConsole } from './components/admin/EvalAdminConsole';
export type { EvalAdminConsoleProps } from './components/admin/EvalAdminConsole';

// Test cases — list view
export { TestCasesListPage } from './components/admin/TestCases/TestCasesListPage';
export type { TestCasesListPageProps } from './components/admin/TestCases/TestCasesListPage';
export { TestCasesTable } from './components/admin/TestCases/TestCasesTable';
export type { TestCasesTableProps } from './components/admin/TestCases/TestCasesTable';
export { ModelsChips } from './components/admin/TestCases/ModelsChips';
export type { ModelsChipsProps } from './components/admin/TestCases/ModelsChips';
export { LastResultBadge } from './components/admin/TestCases/LastResultBadge';
export type { LastResultBadgeProps } from './components/admin/TestCases/LastResultBadge';

// Test case detail — shell + tabs (EditorTab/ResultsTab/HistoryTab are aliased in their index files)
export { TestCaseDetailPage } from './components/admin/TestCaseDetail/TestCaseDetailPage';
export type { TestCaseDetailPageProps } from './components/admin/TestCaseDetail/TestCaseDetailPage';
export { EditorTab } from './components/admin/TestCaseDetail/EditorTab';
export { ResultsTab } from './components/admin/TestCaseDetail/ResultsTab';
export { HistoryTab } from './components/admin/TestCaseDetail/HistoryTab';

// Editor sub-components (useful for consumers wanting to embed pieces)
export { TestCaseEditor } from './components/admin/TestCaseDetail/EditorTab/TestCaseEditor';
export type { TestCaseEditorProps } from './components/admin/TestCaseDetail/EditorTab/TestCaseEditor';
export { EvalTypePicker } from './components/admin/TestCaseDetail/EditorTab/EvalTypePicker';
export { ExpectedJsonField } from './components/admin/TestCaseDetail/EditorTab/ExpectedJsonField';
export { EvalPromptField } from './components/admin/TestCaseDetail/EditorTab/EvalPromptField';
export { ModelsPicker } from './components/admin/TestCaseDetail/EditorTab/ModelsPicker';
export { InputDataField } from './components/admin/TestCaseDetail/EditorTab/InputDataField';
export {
  testCaseEditSchema,
  evalTypeRequiresJudge,
  evalTypeRequiresExpectedJson,
  evalTypeIsProgrammaticOnly,
} from './components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';
export type { TestCaseEditForm } from './components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

// Results sub-components (useful for embedding diff/judge views standalone)
export { RunResultsView } from './components/admin/TestCaseDetail/ResultsTab/RunResultsView';
export type { RunResultsViewProps } from './components/admin/TestCaseDetail/ResultsTab/RunResultsView';
export { ModelResultRow } from './components/admin/TestCaseDetail/ResultsTab/ModelResultRow';
export type { ModelResultRowProps } from './components/admin/TestCaseDetail/ResultsTab/ModelResultRow';
export { ProgrammaticDiffView } from './components/admin/TestCaseDetail/ResultsTab/ProgrammaticDiffView';
export type { ProgrammaticDiffViewProps, DiffSummary } from './components/admin/TestCaseDetail/ResultsTab/ProgrammaticDiffView';
export { JudgeVerdictView } from './components/admin/TestCaseDetail/ResultsTab/JudgeVerdictView';
export type { JudgeVerdictViewProps, JudgeVerdict } from './components/admin/TestCaseDetail/ResultsTab/JudgeVerdictView';

// History
export { RunHistoryTable } from './components/admin/TestCaseDetail/HistoryTab/RunHistoryTable';
export type { RunHistoryTableProps } from './components/admin/TestCaseDetail/HistoryTab/RunHistoryTable';

// Settings
export { SettingsPage } from './components/admin/Settings/SettingsPage';
