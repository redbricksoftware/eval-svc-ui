import React from 'react';
import {
  Routes,
  Route,
  useParams,
  useLocation,
  useNavigate,
} from 'react-router';
import { EvalSvcErrorBoundary } from '../../shared/EvalSvcErrorBoundary';
import { NotAuthorized } from '../../shared/NotAuthorized';
import { TestCasesListPage } from '../TestCases/TestCasesListPage';
import { TestCaseDetailPage } from '../TestCaseDetail/TestCaseDetailPage';
import { SettingsPage } from '../Settings/SettingsPage';

const STRINGS = {
  tabs: {
    testCases: 'Test Cases',
    settings: 'Settings',
  },
};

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
  // EvalAdminConsole is mounted at an arbitrary base path by the consumer
  // (e.g. `/admin/eval`); within those nested Routes we only see the
  // current URL. Subroutes that we render are exactly `settings`, `new`,
  // and `:id` (a UUID). Strip ONLY those tail segments to recover the
  // mount base — never a generic segment, or a click on the Test Cases
  // tab at the index page would strip "/eval" and route to /admin.
  const SUBROUTE_RE =
    /\/(settings|new|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;
  const isSettings = /\/settings\/?$/.test(location.pathname);
  const indexPath = location.pathname.replace(SUBROUTE_RE, '') || '/';
  const settingsPath = `${indexPath}/settings`;

  return (
    <div
      role="tablist"
      aria-label="Eval admin navigation"
      className="flex items-center border-b border-gray-200 px-4 bg-white"
    >
      <TopNavTab active={!isSettings} onClick={() => navigate(indexPath)}>
        {STRINGS.tabs.testCases}
      </TopNavTab>
      <TopNavTab active={isSettings} onClick={() => navigate(settingsPath)}>
        {STRINGS.tabs.settings}
      </TopNavTab>
    </div>
  );
}

interface TopNavTabProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function TopNavTab({ active, onClick, children }: TopNavTabProps) {
  return (
    <button
      role="tab"
      type="button"
      aria-selected={active}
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
  return (
    <EvalSvcErrorBoundary>
      <EvalAdminConsoleInner {...props} />
    </EvalSvcErrorBoundary>
  );
}
