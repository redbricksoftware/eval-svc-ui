import React from 'react';
import {
  Routes,
  Route,
  Navigate,
  useParams,
  useNavigate,
  useLocation,
} from 'react-router';
import { useTranslation } from 'react-i18next';
import { EvalSvcErrorBoundary } from '../../shared/EvalSvcErrorBoundary';
import { NotAuthorized } from '../../shared/NotAuthorized';
import { ConfirmDiscardDialog } from '../../shared/ConfirmDiscardDialog';
import { useEvalSvc } from '../../../provider/evalSvcContext';
import { EVAL_SVC_I18N_NS } from '../../../i18n';
import { TestCasesListPage } from '../TestCases/TestCasesListPage';
import { TestCaseDetailPage } from '../TestCaseDetail/TestCaseDetailPage';
import { SettingsPage } from '../Settings/SettingsPage';
import { EvalSetupWizard } from '../SetupWizard/EvalSetupWizard';
import { SuitesPage } from '../Suites/SuitesPage';
import { ApiKeysPage } from '../ApiKeys/ApiKeysPage';
import { EvalAssistantDrawer } from '../AiCopilot/EvalAssistantDrawer';

export interface EvalAdminConsoleProps {
  /**
   * When provided and `false`, renders <NotAuthorized />.
   * When omitted, assumes the consumer already gated access.
   */
  requirePermission?: boolean;
}

function DetailPageWrapper({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { id } = useParams<{ id: string }>();
  // By id: the form is filled once, and the chosen run belongs to one test case.
  return <TestCaseDetailPage key={id} testCaseId={id} onDirtyChange={onDirtyChange} />;
}

function EvalAdminConsoleInner({ requirePermission }: EvalAdminConsoleProps) {
  // The detail page publishes its editor's unsaved-changes state up here so the
  // top nav — a plain navigate(), which beforeunload never sees — can confirm
  // before discarding edits. The editor reports `false` on unmount, so leaving
  // the detail route by any path clears this on its own.
  const [editorDirty, setEditorDirty] = React.useState(false);
  const [copilotOpen, setCopilotOpen] = React.useState(false);

  if (requirePermission === false) {
    return <NotAuthorized missingPermission="PLATFORM_ADMIN" />;
  }

  return (
    <div className="evalui-console flex flex-col h-full min-h-0">
      <TopNav
        confirmBeforeLeaving={editorDirty}
        copilotOpen={copilotOpen}
        onToggleCopilot={() => setCopilotOpen((prev) => !prev)}
      />

      <div className="flex-1 overflow-auto">
        <Routes>
          <Route index element={<TestCasesListPage />} />
          <Route path="wizard" element={<WizardWrapper />} />
          <Route path="suites" element={<SuitesPage />} />
          <Route path="api-keys" element={<ApiKeysPage />} />
          <Route
            path="new"
            element={
              <TestCaseDetailPage
                testCaseId={undefined}
                mode="create"
                onDirtyChange={setEditorDirty}
              />
            }
          />
          <Route path="settings" element={<SettingsPage />} />
          <Route path=":id" element={<DetailPageWrapper onDirtyChange={setEditorDirty} />} />
          <Route path="*" element={<Navigate to="." replace />} />
        </Routes>
      </div>

      <EvalAssistantDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
    </div>
  );
}

function useMountBase(): { base: string; splat: string } {
  const params = useParams();
  const location = useLocation();
  const splat = params['*'] ?? '';
  const fullPath = location.pathname;
  const base = splat && fullPath.endsWith(splat)
    ? fullPath.slice(0, fullPath.length - splat.length).replace(/\/$/, '')
    : fullPath.replace(/\/$/, '');
  return { base, splat };
}

function WizardWrapper() {
  const { base } = useMountBase();
  return <EvalSetupWizard basePath={base} />;
}

function TopNav({
  confirmBeforeLeaving,
  copilotOpen,
  onToggleCopilot,
}: {
  confirmBeforeLeaving: boolean;
  copilotOpen: boolean;
  onToggleCopilot: () => void;
}) {
  const navigate = useNavigate();
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { base, splat } = useMountBase();
  const indexPath = base || '/';
  const wizardPath = `${base}/wizard`;
  const suitesPath = `${base}/suites`;
  const apiKeysPath = `${base}/api-keys`;
  const settingsPath = `${base}/settings`;
  const isWizard = splat === 'wizard' || splat.startsWith('wizard/');
  const isSuites = splat === 'suites' || splat.startsWith('suites/');
  const isApiKeys = splat === 'api-keys' || splat.startsWith('api-keys/');
  const isSettings = splat === 'settings' || splat.startsWith('settings/');
  const isTestCases = !isWizard && !isSuites && !isApiKeys && !isSettings;

  // Nav target held back while the discard prompt is open.
  const [pendingPath, setPendingPath] = React.useState<string | null>(null);

  function go(path: string) {
    if (confirmBeforeLeaving) {
      setPendingPath(path);
      return;
    }
    navigate(path);
  }

  // Not a same-page tabpanel switcher — each item navigates to a distinct
  // route (Test Cases owns index/new/:id, Settings its own subtree), so
  // there's no single panel a tabpanel/aria-controls could point at across
  // the transition. role="tablist"/"tab" was a WAI-ARIA tabs violation with
  // no tabpanel, no aria-controls, no roving tabindex, and no arrow-key
  // handler (EVALUI-XUX-001). A <nav> with aria-current="page" is the
  // correct pattern for section-level route navigation.
  return (
    <nav
      aria-label={t('console.navAriaLabel')}
      className="flex flex-wrap items-center border-b border-gray-200 px-4 bg-white"
    >
      <TopNavLink active={isWizard} onClick={() => go(wizardPath)}>
        {t('console.tabs.wizard')}
      </TopNavLink>
      <TopNavLink active={isTestCases} onClick={() => go(indexPath)}>
        {t('console.tabs.testCases')}
      </TopNavLink>
      <TopNavLink active={isSuites} onClick={() => go(suitesPath)}>
        {t('console.tabs.suites')}
      </TopNavLink>
      <TopNavLink active={isApiKeys} onClick={() => go(apiKeysPath)}>
        {t('console.tabs.apiKeys')}
      </TopNavLink>
      <TopNavLink active={isSettings} onClick={() => go(settingsPath)}>
        {t('console.tabs.settings')}
      </TopNavLink>

      <button
        type="button"
        aria-pressed={copilotOpen}
        aria-label={t('copilot.toggleAria')}
        onClick={onToggleCopilot}
        className={[
          'ml-auto my-1.5 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
          copilotOpen
            ? 'border-blue-600 bg-blue-50 text-blue-700'
            : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
        ].join(' ')}
      >
        {t('copilot.toggleButton')}
      </button>

      <ConfirmDiscardDialog
        open={pendingPath !== null}
        onOpenChange={(open) => { if (!open) setPendingPath(null); }}
        onConfirm={() => {
          const target = pendingPath;
          setPendingPath(null);
          if (target) navigate(target);
        }}
      />
    </nav>
  );
}

interface TopNavTabProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function TopNavLink({ active, onClick, children }: TopNavTabProps) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={[
        'cursor-pointer px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
        active
          ? 'text-blue-600 border-blue-600'
          : 'text-gray-600 border-transparent hover:text-gray-900',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function EvalAdminConsole(props: EvalAdminConsoleProps) {
  // Forward render-time crashes to the host's onError (same channel used for
  // 5xx/network failures) so a white-screen bug is observable in telemetry.
  const { config } = useEvalSvc();
  return (
    <EvalSvcErrorBoundary onError={(err) => config.onError?.(err)}>
      <EvalAdminConsoleInner {...props} />
    </EvalSvcErrorBoundary>
  );
}
