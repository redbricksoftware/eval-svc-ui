import React, { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLatestRunForTestCase } from '../../../hooks/useLatestRunForTestCase';
import { useRunHistory } from '../../../hooks/useRunHistory';
import { EvalRunStatusENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { EVAL_SVC_I18N_NS } from '../../../i18n';
import { ConfirmDiscardDialog } from '../../shared/ConfirmDiscardDialog';

import { EditorTab } from './EditorTab/index';
import { ResultsTab } from './ResultsTab/index';
import { HistoryTab } from './HistoryTab/index';

type ActiveTab = 'editor' | 'results' | 'history';
// Visual / keyboard order. Results is first so the operator lands on it when
// revisiting an existing test case — Editor is reachable by one keystroke or
// click for the less-frequent "I need to change this test case" workflow.
const TAB_IDS: ActiveTab[] = ['results', 'editor', 'history'];

const pathOfCopy = (id: string) => `../${encodeURIComponent(id)}?tab=editor`;

export interface TestCaseDetailPageProps {
  testCaseId: string | undefined;
  mode?: 'create' | 'edit';
  /**
   * Published whenever the editor tab's unsaved-changes state flips. This page
   * guards its own Back link, but a host that can navigate away by other means
   * (route-level links, a sidebar, its own nav) must block that itself — this
   * is how it learns there is something to block for. `beforeunload` does not
   * fire on in-app navigation.
   */
  onDirtyChange?: (isDirty: boolean) => void;
}

export function TestCaseDetailPage({
  testCaseId,
  mode = 'edit',
  onDirtyChange,
}: TestCaseDetailPageProps) {
  const resolvedMode: 'create' | 'edit' = testCaseId ? mode : 'create';
  const navigate = useNavigate();
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as ActiveTab | null;
  // Default-tab heuristic: an explicit ?tab=X URL wins. Otherwise existing
  // test cases (`mode === 'edit'`) land on Results; new test cases land on
  // Editor. If Results turns out to be disabled (no runs yet) the useEffect
  // below auto-switches to Editor once the runs query resolves.
  const initialDefault: ActiveTab = resolvedMode === 'edit' ? 'results' : 'editor';
  const [activeTab, setActiveTabState] = useState<ActiveTab>(
    tabParam && ['editor', 'results', 'history'].includes(tabParam) ? tabParam : initialDefault,
  );

  const [activeRunId, setActiveRunId] = useState<string | null>(null);

  // Unsaved-changes guard for IN-APP navigation. The editor's beforeunload
  // handler only covers a real document unload; clicking the Back link below
  // is a router transition it never sees, so the edits used to vanish without
  // a word. Mirrors web/'s "beforeunload PLUS a router-level block" convention
  // (CLAUDE.md) at the level a component library can reach.
  const [editorDirty, setEditorDirty] = useState(false);
  /** Where the person wants to go, while they are asked about their unsaved changes. */
  const [askedTo, setAskedTo] = useState<string | null>(null);
  /** The copy that was made while the form had unsaved changes. */
  const [copyId, setCopyId] = useState<string | null>(null);

  function handleEditorDirtyChange(dirty: boolean) {
    setEditorDirty(dirty);
    onDirtyChange?.(dirty);
  }

  function askBeforeLeaving(e: React.MouseEvent<HTMLAnchorElement>, to: string) {
    if (!editorDirty) return;
    e.preventDefault();
    setAskedTo(to);
  }

  function handleCloned(id: string) {
    if (editorDirty) setCopyId(id);
    else navigate(pathOfCopy(id), { relative: 'path' });
  }

  function confirmDiscardAndLeave() {
    setAskedTo(null);
    if (askedTo) navigate(askedTo, { relative: 'path' });
  }

  const { data: latestRun, isLoading: latestRunLoading, isFetching: latestRunFetching } =
    useLatestRunForTestCase(testCaseId ?? '');
  const latestRunId = latestRun?.id ?? null;
  // Loaded vs loading: latestRun === undefined means the query is still
  // resolving; null means it resolved to "no runs exist for this test case."
  // The auto-correct only fires once we KNOW the answer.
  // A remembered "no runs" is asked again after a run was started from the list.
  const runsQueryResolved = !latestRunLoading && !(latestRun === null && latestRunFetching);
  const isLiveRun =
    latestRun?.status === EvalRunStatusENUM.RUNNING ||
    latestRun?.status === EvalRunStatusENUM.PENDING;

  // B1: determine whether history tab has any runs (used to disable in edit mode).
  // Only subscribe the observer in edit mode — in create mode there is no testCaseId
  // and the tab is already unconditionally disabled, so the query is never needed.
  const { data: historyData } = useRunHistory(
    resolvedMode === 'edit' ? (testCaseId ?? '') : '',
  );
  const hasAnyRuns = (historyData?.pages.flatMap((p) => p.items).length ?? 0) > 0;

  function setActiveTab(tab: ActiveTab) {
    setActiveTabState(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  }

  // A1: widen callback to receive both runId and testCaseId so create-mode can navigate
  function handleSaveAndRun(runId: string, savedTestCaseId: string) {
    if (resolvedMode === 'create') {
      // Navigate to the newly-created test case's detail URL with results tab
      navigate(`../${encodeURIComponent(savedTestCaseId)}?tab=results`, { replace: true, relative: 'path' });
    } else {
      setActiveRunId(runId);
      setActiveTab('results');
    }
  }

  function handleSelectRun(runId: string) {
    setActiveRunId(runId);
    setActiveTab('results');
  }

  // B1: Results disabled in create mode, or in edit mode when no run exists yet
  const resultsDisabled = resolvedMode === 'create' || (latestRunId === null && activeRunId === null);
  // B1: History disabled in create mode, or in edit mode when no runs at all
  const historyDisabled = resolvedMode === 'create' || !hasAnyRuns;

  // Auto-correct the default landing when Results is disabled: an existing
  // test case with no runs starts on Results (initialDefault), but Results
  // would render an empty panel. Once the runs query RESOLVES (not just
  // initial loading state) and confirms no runs exist, snap to Editor.
  // Also for ?tab=results: that panel would be blank (eval-svc-ui-003-02).
  //
  // React's "adjust state during render" pattern (not an effect): the branch
  // converges because it sets activeTab to 'editor', after which the
  // `activeTab === 'results'` guard is false on the immediate re-render.
  if (
    runsQueryResolved &&
    activeTab === 'results' &&
    resultsDisabled
  ) {
    setActiveTabState('editor');
  }

  // B3: arrow-key navigation refs for tablist
  const tabRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    editor: null,
    results: null,
    history: null,
  });

  function handleTablistKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const enabledTabs = TAB_IDS.filter((t) => {
      if (t === 'results') return !resultsDisabled;
      if (t === 'history') return !historyDisabled;
      return true;
    });

    const currentIdx = enabledTabs.indexOf(activeTab);

    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = currentIdx < enabledTabs.length - 1 ? currentIdx + 1 : 0;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = currentIdx > 0 ? currentIdx - 1 : enabledTabs.length - 1;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = enabledTabs.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = enabledTabs[nextIdx];
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* A2: Back button + Tab bar */}
      <div className="flex items-center border-b border-gray-200 px-6">
        {/* Back button */}
        <Link
          to=".."
          relative="path"
          onClick={(e) => askBeforeLeaving(e, '..')}
          className="mr-4 text-sm text-gray-500 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-blue-500 shrink-0"
          aria-label={t('detail.backToListAria')}
        >
          {t('detail.backToList')}
        </Link>

        {/* Tab list */}
        <div
          role="tablist"
          aria-label={t('detail.tablistAria')}
          className="flex items-center gap-0"
          onKeyDown={handleTablistKeyDown}
        >
          <TabButton
            id="tab-results"
            controls="panel-results"
            active={activeTab === 'results'}
            disabled={resultsDisabled}
            onClick={() => !resultsDisabled && setActiveTab('results')}
            badge={isLiveRun ? t('detail.liveLabel') : undefined}
            ref={(el) => { tabRefs.current.results = el; }}
          >
            {t('detail.tabs.results')}
          </TabButton>
          <TabButton
            id="tab-editor"
            controls="panel-editor"
            active={activeTab === 'editor'}
            onClick={() => setActiveTab('editor')}
            ref={(el) => { tabRefs.current.editor = el; }}
          >
            {t('detail.tabs.editor')}
          </TabButton>
          <TabButton
            id="tab-history"
            controls="panel-history"
            active={activeTab === 'history'}
            disabled={historyDisabled}
            onClick={() => !historyDisabled && setActiveTab('history')}
            ref={(el) => { tabRefs.current.history = el; }}
          >
            {t('detail.tabs.history')}
          </TabButton>
        </div>
      </div>

      {copyId && (
        <p role="status" className="border-b border-green-200 bg-green-50 px-6 py-2 text-sm text-green-800">
          {t('detail.copyCreated')}{' '}
          <Link to={pathOfCopy(copyId)} relative="path" onClick={(e) => askBeforeLeaving(e, pathOfCopy(copyId))} className="underline">
            {t('detail.openCopy')}
          </Link>
        </p>
      )}

      {/* Tab panels */}
      <div className="flex-1 overflow-auto p-6">
        <div
          id="panel-editor"
          role="tabpanel"
          aria-labelledby="tab-editor"
          hidden={activeTab !== 'editor'}
        >
          {/* EditorTab stays MOUNTED across tab switches (hidden, not
              unmounted) so its react-hook-form state survives a trip to
              Results/History — unmounting it silently discarded unsaved edits
              (prod-review HIGH). */}
          <EditorTab
            testCaseId={testCaseId}
            mode={resolvedMode}
            onSaveAndRun={handleSaveAndRun}
            onCloneSuccess={handleCloned}
            onDirtyChange={handleEditorDirtyChange}
          />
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
              onRerunAll={setActiveRunId}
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

      <ConfirmDiscardDialog
        open={askedTo !== null}
        onOpenChange={(open) => { if (!open) setAskedTo(null); }}
        onConfirm={confirmDiscardAndLeave}
      />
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
  ref?: React.Ref<HTMLButtonElement>;
}

const TabButton = React.forwardRef<HTMLButtonElement, Omit<TabButtonProps, 'ref'>>(
  function TabButton({ id, controls, active, disabled, onClick, badge, children }, ref) {
    return (
      <button
        ref={ref}
        id={id}
        role="tab"
        type="button"
        aria-selected={active}
        aria-controls={controls}
        aria-disabled={disabled}
        tabIndex={active ? 0 : -1}
        onClick={onClick}
        className={[
          'relative px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
          active
            ? 'cursor-pointer border-blue-600 text-blue-600'
            : disabled
            ? 'border-transparent text-gray-300 cursor-not-allowed'
            : 'cursor-pointer border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300',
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
);
