import React from 'react';
import { Routes, Route, useParams, NavLink } from 'react-router';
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
      {/* Top-level tab bar — Test Cases + Settings. Active state is driven
          by NavLink so the URL is the source of truth. */}
      <div
        role="tablist"
        aria-label="Eval admin navigation"
        className="flex items-center border-b border-gray-200 px-4 bg-white"
      >
        <NavLink
          to="."
          end
          role="tab"
          className={({ isActive }) =>
            `px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              isActive
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`
          }
        >
          {STRINGS.tabs.testCases}
        </NavLink>
        <NavLink
          to="settings"
          role="tab"
          className={({ isActive }) =>
            `px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              isActive
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`
          }
        >
          {STRINGS.tabs.settings}
        </NavLink>
      </div>

      {/* Routed content */}
      <div className="flex-1 overflow-auto">
        <Routes>
          <Route index element={<TestCasesListPage />} />
          <Route path="new" element={<TestCaseDetailPage testCaseId={undefined} mode="create" />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path=":id" element={<DetailPageWrapper />} />
        </Routes>
      </div>
    </div>
  );
}

export function EvalAdminConsole(props: EvalAdminConsoleProps) {
  return (
    <EvalSvcErrorBoundary>
      <EvalAdminConsoleInner {...props} />
    </EvalSvcErrorBoundary>
  );
}
