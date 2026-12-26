// Hooks-only entry point (slim bundle for tree-shaking).
//
// CURATED named exports (not `export *`): a star spread would leak every
// internal symbol into the public API. We export the hook functions plus the
// request/response shapes a caller passes or receives. `src/index.ts`
// re-exports this module so the two entry points never drift.
export { cacheKeys } from './hooks/cacheKeys';

export { useTestCases } from './hooks/useTestCases';
export type { TestCasesListArgs, TestCasesListResponse } from './hooks/useTestCases';
export { useTestCase } from './hooks/useTestCase';
export { useCreateTestCase } from './hooks/useCreateTestCase';
export { useUpdateTestCase } from './hooks/useUpdateTestCase';
export type { UpdateTestCaseMutationArgs } from './hooks/useUpdateTestCase';
export { useDeleteTestCase } from './hooks/useDeleteTestCase';
export { useCloneTestCase } from './hooks/useCloneTestCase';
export type { CloneTestCaseArgs } from './hooks/useCloneTestCase';
export { useRun } from './hooks/useRun';
export { useRunCells } from './hooks/useRunCells';
export type { RunCellsArgs, RunCellsResponse } from './hooks/useRunCells';
export { useRunHistory } from './hooks/useRunHistory';
export type { RunHistoryResponse } from './hooks/useRunHistory';
export { useLatestRunForTestCase } from './hooks/useLatestRunForTestCase';
export { useLatestRunsForTestCases } from './hooks/useLatestRunsForTestCases';
export type { LatestRunsResult } from './hooks/useLatestRunsForTestCases';
export { useRerunCell } from './hooks/useRerunCell';
export type { RerunCellArgs } from './hooks/useRerunCell';
export { useRerunRun } from './hooks/useRerunRun';
export type { RerunRunArgs, RerunRunResult } from './hooks/useRerunRun';
export { useAddCellAndRun } from './hooks/useAddCellAndRun';
export type { AddCellAndRunArgs } from './hooks/useAddCellAndRun';
export { useCatalogModels, useRefreshOllamaModels } from './hooks/useCatalogModels';
export { useRunEventsSse } from './hooks/useRunEventsSse';
export {
  useEvalSettings,
  useUpdateEvalSettings,
  useTestProviderKey,
} from './hooks/useEvalSettings';
export {
  useRotateWebhookToken,
  useRevokeWebhookToken,
} from './hooks/useWebhookToken';
export { useUploadAttachment } from './hooks/useUploadAttachment';
export { useSuiteSummary } from './hooks/useSuiteSummary';
export {
  useEvalApiKeys,
  useCreateEvalApiKey,
  useRevokeEvalApiKey,
} from './hooks/useEvalApiKeys';
export type {
  EvalMcpRole,
  EvalApiKeyMetadataDTO,
  CreateEvalApiKeyDTO,
  IssuedEvalApiKeyDTO,
} from './hooks/useEvalApiKeys';
export {
  useEvalAiStatus,
  streamEvalAiChat,
  parseEvalAiStreamChunk,
} from './hooks/useEvalAi';
export type {
  EvalAiToolCall,
  EvalAiStreamEvent,
  EvalAiChatMessage,
  StreamEvalAiChatCallbacks,
} from './hooks/useEvalAi';
