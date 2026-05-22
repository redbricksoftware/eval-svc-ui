import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ModelsChips } from '../../../src/components/admin/TestCases/ModelsChips';

const models = [
  { provider: 'ANTHROPIC' as const, modelId: 'claude-opus-4-7' },
  { provider: 'OPENAI' as const, modelId: 'gpt-4o' },
  { provider: 'GEMINI' as const, modelId: 'gemini-2.0-flash' },
];

describe('ModelsChips', () => {
  it('renders chips for each visible model', () => {
    render(<ModelsChips models={models.slice(0, 2)} />);
    expect(screen.getByText(/anthropic.*claude-opus-4-7/i)).toBeInTheDocument();
    expect(screen.getByText(/openai.*gpt-4o/i)).toBeInTheDocument();
  });

  it('shows overflow badge when models exceed maxVisible', () => {
    render(<ModelsChips models={models} maxVisible={2} />);
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('does not show overflow badge when models fit within maxVisible', () => {
    render(<ModelsChips models={models.slice(0, 2)} maxVisible={2} />);
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it('defaults maxVisible to 2', () => {
    render(<ModelsChips models={models} />);
    // First 2 visible, +1 overflow
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('renders nothing when models array is empty', () => {
    const { container } = render(<ModelsChips models={[]} />);
    // No chips or overflow
    const chips = container.querySelectorAll('span > span');
    expect(chips).toHaveLength(0);
  });

  it('shows all models when maxVisible exceeds length', () => {
    render(<ModelsChips models={models} maxVisible={10} />);
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
    expect(screen.getByText(/anthropic.*claude-opus-4-7/i)).toBeInTheDocument();
    expect(screen.getByText(/openai.*gpt-4o/i)).toBeInTheDocument();
    expect(screen.getByText(/gemini.*gemini-2.0-flash/i)).toBeInTheDocument();
  });
});
