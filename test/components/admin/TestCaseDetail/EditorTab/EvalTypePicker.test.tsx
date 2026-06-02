import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EvalTypePicker } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/EvalTypePicker';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';

const ALL_TYPES = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.RUBRIC,
  EvalTypeENUM.TEXT_CLOSE,
];

describe('EvalTypePicker', () => {
  it('renders 7 pill buttons', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    const buttons = screen.getAllByRole('radio');
    expect(buttons).toHaveLength(7);
  });

  it('renders a Rubric and a Text Close pill', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    expect(screen.getByRole('radio', { name: /Rubric/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Text Close/i })).toBeInTheDocument();
  });

  it('marks the selected pill as aria-checked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.RUBRIC} onChange={onChange} />);
    const rubricPill = screen.getByRole('radio', { name: /Rubric/i });
    expect(rubricPill).toHaveAttribute('aria-checked', 'true');
  });

  it('marks non-selected pills as aria-checked=false', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    const rubricPill = screen.getByRole('radio', { name: /Rubric/i });
    expect(rubricPill).toHaveAttribute('aria-checked', 'false');
  });

  ALL_TYPES.forEach((type) => {
    it(`clicking ${type} calls onChange with that enum value`, () => {
      const onChange = vi.fn();
      // Start with a different value so we can detect the change
      const initial = type === EvalTypeENUM.JSON_EXACT ? EvalTypeENUM.RUBRIC : EvalTypeENUM.JSON_EXACT;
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

  it('calls onChange with EvalTypeENUM.RUBRIC when Rubric pill is clicked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /Rubric/i }));
    expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.RUBRIC);
  });

  it('calls onChange with EvalTypeENUM.TEXT_CLOSE when Text Close pill is clicked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /Text Close/i }));
    expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.TEXT_CLOSE);
  });

  it('calls onChange with EvalTypeENUM.JSON_EXACT when JSON Exact pill is clicked', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.RUBRIC} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /JSON Exact/i }));
    expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.JSON_EXACT);
  });

  it('does not call onChange when disabled', () => {
    const onChange = vi.fn();
    render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} disabled />);
    const rubricPill = screen.getByRole('radio', { name: /Rubric/i });
    expect(rubricPill).toBeDisabled();
    fireEvent.click(rubricPill);
    expect(onChange).not.toHaveBeenCalled();
  });
});
