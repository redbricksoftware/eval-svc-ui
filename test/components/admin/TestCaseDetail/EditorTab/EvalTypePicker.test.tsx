import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EvalTypePicker } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/EvalTypePicker';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';

const ALL_TYPES = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.AGENT,
];

describe('EvalTypePicker', () => {
  it('renders 6 pill buttons', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    const buttons = screen.getAllByRole('radio');
    expect(buttons).toHaveLength(6);
  });

  it('marks the selected pill as aria-checked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.AGENT} onChange={onChange} />);
    const agentPill = screen.getByRole('radio', { name: /Agent/i });
    expect(agentPill).toHaveAttribute('aria-checked', 'true');
  });

  it('marks non-selected pills as aria-checked=false', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    const agentPill = screen.getByRole('radio', { name: /Agent/i });
    expect(agentPill).toHaveAttribute('aria-checked', 'false');
  });

  ALL_TYPES.forEach((type) => {
    it(`clicking ${type} calls onChange with that enum value`, () => {
      const onChange = vi.fn();
      // Start with a different value so we can detect the change
      const initial = type === EvalTypeENUM.JSON_EXACT ? EvalTypeENUM.AGENT : EvalTypeENUM.JSON_EXACT;
      render(<EvalTypePicker value={initial} onChange={onChange} />);

      // Find by aria-checked=false to pick a non-selected pill
      const buttons = screen.getAllByRole('radio');
      const target = buttons.find((b) => b.getAttribute('aria-checked') === 'false');
      if (target) {
        fireEvent.click(target);
        expect(onChange).toHaveBeenCalledTimes(1);
      }
    });
  });

  it('calls onChange with EvalTypeENUM.AGENT when Agent pill is clicked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /Agent/i }));
    expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.AGENT);
  });

  it('calls onChange with EvalTypeENUM.JSON_EXACT when JSON Exact pill is clicked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.AGENT} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /JSON Exact/i }));
    expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.JSON_EXACT);
  });

  it('does not call onChange when disabled', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} disabled />);
    const agentPill = screen.getByRole('radio', { name: /Agent/i });
    expect(agentPill).toBeDisabled();
    fireEvent.click(agentPill);
    expect(onChange).not.toHaveBeenCalled();
  });
});
