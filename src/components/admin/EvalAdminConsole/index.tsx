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

function DetailPageWrapper() {
  const { id } = useParams<{ id: string }>();
  return <TestCaseDetailPage testCaseId={id} />;
}

function EvalAdminConsoleInner({ requirePermission }: EvalAdminConsoleProps) {
  if (requirePermission === false) {
    return <NotAuthorized missingPermission="PLATFORM_ADMIN" />;
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <TopNav />

      <div className="flex-1 overflow-auto">
        <Routes>
          <Route index element={<TestCasesListPage />} />
          <Route
            path="new"
            element={<TestCaseDetailPage testCaseId={undefined} mode="create" />}
          />
          <Route path="settings" element={<SettingsPage />} />
          <Route path=":id" element={<DetailPageWrapper />} />
        </Routes>
      </div>
    </div>
  );
}

function TopNav() {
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
      <TopNavLink active={!isSettings} onClick={() => navigate(indexPath)}>
        {t('console.tabs.testCases')}
      </TopNavLink>
      <TopNavLink active={isSettings} onClick={() => navigate(settingsPath)}>
        {t('console.tabs.settings')}
      </TopNavLink>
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
