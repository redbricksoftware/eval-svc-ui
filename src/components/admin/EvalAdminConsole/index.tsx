import React from 'react';
import { Routes, Route, useParams } from 'react-router';
import { EvalSvcErrorBoundary } from '../../shared/EvalSvcErrorBoundary';
import { NotAuthorized } from '../../shared/NotAuthorized';
import { TestCasesListPage } from '../TestCases/TestCasesListPage';
import { TestCaseDetailPage } from '../TestCaseDetail/TestCaseDetailPage';

const STRINGS = {
  tabs: {
    testCases: 'Test Cases',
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
      {/* Top-level tab bar — single tab in v1, designed to grow */}
      <div
        role="tablist"
        aria-label="Eval admin navigation"
        className="flex items-center border-b border-gray-200 px-4 bg-white"
      >
        <button
          role="tab"
          type="button"
          aria-selected={true}
          className="px-4 py-3 text-sm font-medium text-blue-600 border-b-2 border-blue-600 -mb-px"
        >
          {STRINGS.tabs.testCases}
        </button>
      </div>

      {/* Routed content */}
      <div className="flex-1 overflow-auto">
        <Routes>
          <Route index element={<TestCasesListPage />} />
          <Route path="new" element={<TestCaseDetailPage testCaseId={undefined} mode="create" />} />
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
