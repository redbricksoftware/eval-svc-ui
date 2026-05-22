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
