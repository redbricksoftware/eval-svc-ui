import React from 'react';
import {
  Routes,
  Route,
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

  if (requirePermission === false) {
    return <NotAuthorized missingPermission="PLATFORM_ADMIN" />;
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <TopNav confirmBeforeLeaving={editorDirty} />

      <div className="flex-1 overflow-auto">
        <Routes>
          <Route index element={<TestCasesListPage />} />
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
        </Routes>
      </div>
    </div>
  );
}

function TopNav({ confirmBeforeLeaving }: { confirmBeforeLeaving: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // EvalAdminConsole is mounted at an arbitrary base path by the consumer
  // (e.g. `/admin/eval/*`). To recover the mount base WITHOUT assuming detail
  // ids are UUID-shaped (the previous regex-strip approach), strip the splat
  // tail (`params['*']`) — react-router gives us exactly the part of the URL
  // BELOW this route, so removing it leaves the mount base for any id shape.
  const params = useParams();
  const splat = params['*'] ?? '';
  const fullPath = location.pathname;
  const base = splat && fullPath.endsWith(splat)
    ? fullPath.slice(0, fullPath.length - splat.length).replace(/\/$/, '')
    : fullPath.replace(/\/$/, '');
  const indexPath = base || '/';
  const settingsPath = `${base}/settings`;
  // Active when the splat (the part below the mount) is the settings subroute.
  const isSettings = splat === 'settings' || splat.startsWith('settings/');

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
      className="flex items-center border-b border-gray-200 px-4 bg-white"
    >
      <TopNavLink active={!isSettings} onClick={() => go(indexPath)}>
        {t('console.tabs.testCases')}
      </TopNavLink>
      <TopNavLink active={isSettings} onClick={() => go(settingsPath)}>
        {t('console.tabs.settings')}
      </TopNavLink>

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
