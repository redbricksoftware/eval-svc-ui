// Only the page-level export is part of the public API. ModelResultRow,
// ProgrammaticDiffView, and JudgeVerdictView are internal composition details
// whose props churn freely — do NOT re-export them here.
export { RunResultsView as ResultsTab } from './RunResultsView';
export type { RunResultsViewProps } from './RunResultsView';
