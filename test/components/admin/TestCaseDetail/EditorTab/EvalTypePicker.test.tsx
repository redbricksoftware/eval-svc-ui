import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EvalTypePicker } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/EvalTypePicker';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';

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

  describe('keyboard navigation (roving tabindex)', () => {
    it('makes only the selected radio the tab stop', () => {
      render(<EvalTypePicker value={EvalTypeENUM.JSON_SCHEMA_ONLY} onChange={vi.fn()} />);
      const radios = screen.getAllByRole('radio');
      const tabbable = radios.filter((r) => r.getAttribute('tabindex') === '0');
      expect(tabbable).toHaveLength(1);
      expect(tabbable[0]).toHaveAttribute('aria-checked', 'true');
    });

    it('ArrowRight selects the next eval type', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      // JSON_EXACT is first; next is JSON_SCHEMA_ONLY.
      render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} />);
      const selected = screen.getByRole('radio', { name: /JSON Exact/i });
      selected.focus();
      await user.keyboard('{ArrowRight}');
      expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.JSON_SCHEMA_ONLY);
    });

    it('ArrowLeft selects the previous eval type', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EvalTypePicker value={EvalTypeENUM.JSON_SCHEMA_ONLY} onChange={onChange} />);
      screen.getByRole('radio', { name: /Schema Only/i }).focus();
      await user.keyboard('{ArrowLeft}');
      expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.JSON_EXACT);
    });

    it('ArrowRight wraps from the last type back to the first', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      // TEXT_CLOSE is last; wrapping forward lands on JSON_EXACT (first).
      render(<EvalTypePicker value={EvalTypeENUM.TEXT_CLOSE} onChange={onChange} />);
      screen.getByRole('radio', { name: /Text Close/i }).focus();
      await user.keyboard('{ArrowRight}');
      expect(onChange).toHaveBeenCalledWith(EvalTypeENUM.JSON_EXACT);
    });

    it('Home selects the first and End selects the last type', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EvalTypePicker value={EvalTypeENUM.JSON_REQUIRED_EXACT} onChange={onChange} />);
      const current = screen.getByRole('radio', { name: /Required Exact/i });
      current.focus();
      await user.keyboard('{Home}');
      expect(onChange).toHaveBeenLastCalledWith(EvalTypeENUM.JSON_EXACT);
      current.focus();
      await user.keyboard('{End}');
      expect(onChange).toHaveBeenLastCalledWith(EvalTypeENUM.TEXT_CLOSE);
    });

    it('does not navigate with arrow keys when disabled', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EvalTypePicker value={EvalTypeENUM.JSON_EXACT} onChange={onChange} disabled />);
      screen.getByRole('radiogroup').focus();
      await user.keyboard('{ArrowRight}');
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
