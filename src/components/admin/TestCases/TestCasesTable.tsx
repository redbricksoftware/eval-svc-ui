import React from 'react';
import type { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import { ModelsChips } from './ModelsChips';
import { LastResultBadge } from './LastResultBadge';

const STRINGS = {
  columns: {
    name: 'Name',
    evalType: 'Eval Type',
    models: 'Models',
    tags: 'Tags',
    lastResult: 'Last Result',
    enabled: 'Status',
    actions: 'Actions',
  },
  actions: {
    open: 'Open',
    run: 'Run',
  },
  enabled: 'Enabled',
  disabled: 'Disabled',
};

export interface TestCasesTableProps {
  items: TestCaseDTO[];
  onRowClick: (id: string) => void;
  onRunClick: (id: string) => void;
}

export function TestCasesTable({ items, onRowClick, onRunClick }: TestCasesTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.name}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.evalType}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.models}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.tags}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.lastResult}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.enabled}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {STRINGS.columns.actions}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {items.map((item) => (
            <tr
              key={item.id}
              className="hover:bg-gray-50 transition-colors"
            >
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onRowClick(item.id)}
                  className="font-medium text-blue-600 hover:underline text-left"
                >
                  {item.name}
                </button>
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
                  {item.evalType}
                </span>
              </td>
              <td className="px-4 py-3">
                <ModelsChips models={item.models} />
              </td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              </td>
              <td className="px-4 py-3">
                <LastResultBadge testCaseId={item.id} />
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.enabled
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item.enabled ? STRINGS.enabled : STRINGS.disabled}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Open ${item.name}`}
                    onClick={() => onRowClick(item.id)}
                    className="rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                  >
                    {STRINGS.actions.open}
                  </button>
                  <button
                    type="button"
                    aria-label={`Run ${item.name}`}
                    onClick={() => onRunClick(item.id)}
                    className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                  >
                    {STRINGS.actions.run}
                  </button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
