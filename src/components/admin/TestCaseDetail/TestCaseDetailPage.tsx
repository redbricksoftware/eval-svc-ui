/**
 * TestCaseDetailPage — tab shell (Editor / Results / History).
 *
 * Subagent 3b's EditorTab, ResultsTab, HistoryTab implementations will replace
 * the placeholder imports below. The interface each tab receives is stable:
 *
 *   <EditorTab
 *     testCaseId={testCaseId}
 *     mode={mode}
 *     onSaveAndRun={(runId) => { setActiveTab('results'); setActiveRunId(runId); }}
 *   />
 *
 *   <ResultsTab
 *     runId={activeRunId ?? latestRunId}
 *     testCaseId={testCaseId ?? ''}
 *   />
 *
 *   <HistoryTab
 *     testCaseId={testCaseId ?? ''}
 *     onSelectRun={(runId) => { setActiveTab('results'); setActiveRunId(runId); }}
 *   />
 */
import React, { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLatestRunForTestCase } from '../../../hooks/useLatestRunForTestCase';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-run-status.enum';

// Stub imports — Subagent 3b replaces these with real components from their directories
import { EditorTab } from './EditorTab/index';
import { ResultsTab } from './ResultsTab/index';
import { HistoryTab } from './HistoryTab/index';

const STRINGS = {
  tabs: {
    editor: 'Editor',
    results: 'Results',
    history: 'History',
  },
  backToList: '← Back to list',
  liveLabel: 'live',
};

type ActiveTab = 'editor' | 'results' | 'history';

export interface TestCaseDetailPageProps {
  testCaseId: string | undefined;
  mode?: 'create' | 'edit';
}

export function TestCaseDetailPage({ testCaseId, mode = 'edit' }: TestCaseDetailPageProps) {
  const resolvedMode: 'create' | 'edit' = testCaseId ? mode : 'create';

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as ActiveTab | null;
  const [activeTab, setActiveTabState] = useState<ActiveTab>(
    tabParam && ['editor', 'results', 'history'].includes(tabParam) ? tabParam : 'editor',
  );

  const [activeRunId, setActiveRunId] = useState<string | null>(null);

  const { data: latestRun } = useLatestRunForTestCase(testCaseId ?? '');
  const latestRunId = latestRun?.id ?? null;
  const isLiveRun =
    latestRun?.status === EvalRunStatusENUM.RUNNING ||
    latestRun?.status === EvalRunStatusENUM.PENDING;

  function setActiveTab(tab: ActiveTab) {
    setActiveTabState(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  }

  function handleSaveAndRun(runId: string) {
    setActiveRunId(runId);
    setActiveTab('results');
  }

  function handleSelectRun(runId: string) {
    setActiveRunId(runId);
    setActiveTab('results');
  }

  // Results and History tabs are disabled in create mode
  const resultsDisabled = resolvedMode === 'create';
  const historyDisabled = resolvedMode === 'create';

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div
        role="tablist"
        aria-label="Test case detail tabs"
        className="flex items-center gap-0 border-b border-gray-200 px-6"
      >
        <TabButton
          id="tab-editor"
          controls="panel-editor"
          active={activeTab === 'editor'}
          onClick={() => setActiveTab('editor')}
        >
          {STRINGS.tabs.editor}
        </TabButton>
        <TabButton
          id="tab-results"
          controls="panel-results"
          active={activeTab === 'results'}
          disabled={resultsDisabled}
          onClick={() => !resultsDisabled && setActiveTab('results')}
          badge={isLiveRun ? STRINGS.liveLabel : undefined}
        >
          {STRINGS.tabs.results}
        </TabButton>
        <TabButton
          id="tab-history"
          controls="panel-history"
          active={activeTab === 'history'}
          disabled={historyDisabled}
          onClick={() => !historyDisabled && setActiveTab('history')}
        >
          {STRINGS.tabs.history}
        </TabButton>
      </div>

      {/* Tab panels */}
      <div className="flex-1 overflow-auto">
        <div
          id="panel-editor"
          role="tabpanel"
          aria-labelledby="tab-editor"
          hidden={activeTab !== 'editor'}
        >
          {activeTab === 'editor' && (
            <EditorTab
              testCaseId={testCaseId}
              mode={resolvedMode}
              onSaveAndRun={handleSaveAndRun}
            />
          )}
        </div>
        <div
          id="panel-results"
          role="tabpanel"
          aria-labelledby="tab-results"
          hidden={activeTab !== 'results'}
        >
          {activeTab === 'results' && testCaseId && (activeRunId ?? latestRunId) && (
            <ResultsTab
              runId={(activeRunId ?? latestRunId) as string}
              testCaseId={testCaseId}
            />
          )}
        </div>
        <div
          id="panel-history"
          role="tabpanel"
          aria-labelledby="tab-history"
          hidden={activeTab !== 'history'}
        >
          {activeTab === 'history' && testCaseId && (
            <HistoryTab
              testCaseId={testCaseId}
              onSelectRun={handleSelectRun}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── internal TabButton ────────────────────────────────────────────────────────

interface TabButtonProps {
  id: string;
  controls: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  badge?: string;
  children: React.ReactNode;
}

function TabButton({ id, controls, active, disabled, onClick, badge, children }: TabButtonProps) {
  return (
    <button
      id={id}
      role="tab"
      type="button"
      aria-selected={active}
      aria-controls={controls}
      aria-disabled={disabled}
      onClick={onClick}
      className={[
        'relative px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
        active
          ? 'border-blue-600 text-blue-600'
          : disabled
          ? 'border-transparent text-gray-300 cursor-not-allowed'
          : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300',
      ].join(' ')}
    >
      {children}
      {badge && (
        <span className="ml-1.5 inline-flex items-center rounded-full bg-yellow-100 px-1.5 py-0.5 text-xs font-medium text-yellow-800">
          {badge}
        </span>
      )}
    </button>
  );
}
