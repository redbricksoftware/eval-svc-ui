import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestCasesTable } from '../../../src/components/admin/TestCases/TestCasesTable';

// The table resolves all rows' latest runs via one batch hook; mock it so these
// tests don't need a provider. LastResultBadge is presentational (props only).
vi.mock('../../../src/hooks/useLatestRunsForTestCases', () => ({
  useLatestRunsForTestCases: () => ({ byTestCaseId: new Map(), isLoading: false }),
}));

const items = [
  {
    id: 'tc1',
    name: 'Invoice Extraction',
    description: null,
    systemPrompt: 'sys',
    userPrompt: 'usr',
    inputData: 'data',
    evalType: 'JSON_EXACT' as const,
    expectedJson: {},
    evalPrompt: null,
    models: [{ provider: 'ANTHROPIC' as const, modelId: 'claude-opus-4-7' }],
    fieldOverrides: null,
    tags: ['billing', 'extraction'],
    enabled: true,
    createdBy: null,
    updatedBy: null,
    createdAt: '2026-05-22T00:00:00Z',
    updatedAt: '2026-05-22T00:00:00Z',
  },
  {
    id: 'tc2',
    name: 'Email Classification',
    description: null,
    systemPrompt: 'sys2',
    userPrompt: 'usr2',
    inputData: 'data2',
    evalType: 'RUBRIC' as const,
    expectedJson: null,
    evalPrompt: 'Judge if the classification is correct.',
    models: [
      { provider: 'OPENAI' as const, modelId: 'gpt-4o' },
      { provider: 'GEMINI' as const, modelId: 'gemini-2.0-flash' },
    ],
    fieldOverrides: null,
    tags: [],
    enabled: false,
    createdBy: null,
    updatedBy: null,
    createdAt: '2026-05-22T00:00:00Z',
    updatedAt: '2026-05-22T00:00:00Z',
  },
];

describe('TestCasesTable', () => {
  let onRowClick: ReturnType<typeof vi.fn>;
  let onRunClick: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onRowClick = vi.fn();
    onRunClick = vi.fn();
  });

  it('renders a row for each item', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    expect(screen.getByText('Invoice Extraction')).toBeInTheDocument();
    expect(screen.getByText('Email Classification')).toBeInTheDocument();
  });

  it('renders the translated eval-type label (not the raw enum) to match the filter dropdown', () => {
    // The cell must render the same friendly label the list-page filter uses,
    // not the raw enum token (finding 02-F5).
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    expect(screen.getByText('JSON Exact')).toBeInTheDocument();
    expect(screen.getByText('Rubric')).toBeInTheDocument();
    // The raw enum tokens must NOT leak into the UI.
    expect(screen.queryByText('JSON_EXACT')).toBeNull();
    expect(screen.queryByText('RUBRIC')).toBeNull();
  });

  it('renders tag badges', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    expect(screen.getByText('billing')).toBeInTheDocument();
    expect(screen.getByText('extraction')).toBeInTheDocument();
  });

  it('renders enabled/disabled status', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    expect(screen.getByText('Enabled')).toBeInTheDocument();
    expect(screen.getByText('Disabled')).toBeInTheDocument();
  });

  it('calls onRowClick when name button is clicked', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    fireEvent.click(screen.getByText('Invoice Extraction'));
    expect(onRowClick).toHaveBeenCalledWith('tc1');
  });

  it('calls onRowClick when Open button is clicked', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    const openButtons = screen.getAllByText('Open');
    fireEvent.click(openButtons[0]);
    expect(onRowClick).toHaveBeenCalledWith('tc1');
  });

  it('calls onRunClick when Run button is clicked', () => {
    render(<TestCasesTable items={items} onRowClick={onRowClick} onRunClick={onRunClick} />);
    const runButtons = screen.getAllByText('Run');
    fireEvent.click(runButtons[1]);
    expect(onRunClick).toHaveBeenCalledWith('tc2');
  });

  it('renders empty table body with no items', () => {
    render(<TestCasesTable items={[]} onRowClick={onRowClick} onRunClick={onRunClick} />);
    const rows = screen.queryAllByRole('row');
    // Only the header row
    expect(rows).toHaveLength(1);
  });

  it('renders a compact image count badge only for rows with attachments', () => {
    const withAttachments = [
      {
        ...items[0],
        attachments: [
          {
            id: '01900000-0000-7000-8000-000000000001',
            sha256: 'a'.repeat(64),
            mimeType: 'image/png' as const,
            filename: 'a.png',
          },
          {
            id: '01900000-0000-7000-8000-000000000002',
            sha256: 'b'.repeat(64),
            mimeType: 'image/jpeg' as const,
            filename: 'b.jpg',
          },
        ],
      },
      {
        ...items[1],
        attachments: [],
      },
    ];
    render(
      <TestCasesTable
        items={withAttachments}
        onRowClick={onRowClick}
        onRunClick={onRunClick}
      />,
    );
    expect(screen.getByText('2 images')).toBeInTheDocument();
    expect(screen.queryByText('0 images')).toBeNull();
  });
});
