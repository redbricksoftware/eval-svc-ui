import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  EvalOutputEnforcementENUM,
  EvalOutputFormatENUM,
  EvalProviderENUM,
  EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';
import { makeWrapper } from '../../../../test-utils';
import { OutputContractSection } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/OutputContractSection';
import {
  testCaseEditSchema,
  type TestCaseEditForm,
} from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

function Harness({
  evalType,
  expectedJson = null,
  outputFormat = null,
  outputSchema = null,
  outputEnforcement = EvalOutputEnforcementENUM.NONE,
  onSubmitSpy,
}: {
  evalType: EvalTypeENUM;
  expectedJson?: unknown;
  outputFormat?: EvalOutputFormatENUM | null;
  outputSchema?: unknown;
  outputEnforcement?: EvalOutputEnforcementENUM;
  onSubmitSpy?: (data: TestCaseEditForm) => void;
}) {
  const {
    control,
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<TestCaseEditForm, unknown, TestCaseEditForm>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(testCaseEditSchema) as any,
    defaultValues: {
      name: 'Test',
      description: null,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      inputData: '',
      evalType,
      outputFormat,
      outputSchema,
      outputSample: null,
      outputEnforcement,
      expectedJson,
      expectedText: evalType === EvalTypeENUM.TEXT_CLOSE ? 'gold' : null,
      evalPrompt: 'check',
      models: [{ provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-sonnet-5-6' }],
      tags: [],
      enabled: true,
    },
  });
  const watchedFormat = useWatch({ control, name: 'outputFormat' });
  const watchedEnforcement = useWatch({ control, name: 'outputEnforcement' });
  const watchedSchema = useWatch({ control, name: 'outputSchema' });

  return (
    <form onSubmit={handleSubmit((d) => onSubmitSpy?.(d))}>
      <OutputContractSection
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        evalType={evalType}
        expectedJson={expectedJson}
      />
      <output data-testid="state">
        {JSON.stringify({
          format: watchedFormat,
          enforcement: watchedEnforcement,
          schema: watchedSchema,
        })}
      </output>
      <button type="submit">Submit</button>
    </form>
  );
}

describe('OutputContractSection', () => {
  it('locks output format to JSON for JSON eval types', () => {
    render(
      <Harness
        evalType={EvalTypeENUM.JSON_REQUIRED_CLOSE}
        expectedJson={{ customer: 'Acme' }}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByRole('button', { name: 'JSON' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'XML' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Text' })).toBeDisabled();
    expect(screen.getByText(/JSON eval types require JSON output/i)).toBeInTheDocument();
  });

  it('infers JSON schema from Expected JSON without ground-truth values and switches enforcement to Native', async () => {
    render(
      <Harness
        evalType={EvalTypeENUM.JSON_REQUIRED_CLOSE}
        expectedJson={{ customer: 'Acme Corp', total: 2400 }}
      />,
      { wrapper: makeWrapper() },
    );

    fireEvent.click(screen.getByRole('button', { name: /Infer from Expected JSON/i }));

    await waitFor(() => {
      const state = JSON.parse(screen.getByTestId('state').textContent ?? '{}') as {
        enforcement: string;
        schema: Record<string, unknown>;
      };
      expect(state.enforcement).toBe(EvalOutputEnforcementENUM.NATIVE);
      expect(state.schema).toEqual({
        type: 'object',
        properties: {
          customer: { type: 'string' },
          total: { type: 'integer' },
        },
        required: ['customer', 'total'],
        additionalProperties: false,
      });
    });
  });

  it('allows switching between Text, XML, and JSON on RUBRIC evals and disables Native for XML', async () => {
    render(
      <Harness
        evalType={EvalTypeENUM.RUBRIC}
        outputFormat={EvalOutputFormatENUM.JSON}
        outputSchema={{ type: 'object', properties: { a: { type: 'string' } } }}
        outputEnforcement={EvalOutputEnforcementENUM.NATIVE}
      />,
      { wrapper: makeWrapper() },
    );

    fireEvent.click(screen.getByRole('button', { name: 'XML' }));

    await waitFor(() => {
      const state = JSON.parse(screen.getByTestId('state').textContent ?? '{}') as {
        format: string;
        enforcement: string;
      };
      expect(state.format).toBe(EvalOutputFormatENUM.XML);
      expect(state.enforcement).toBe(EvalOutputEnforcementENUM.PROMPT);
    });
    expect(screen.getByRole('button', { name: /Native structured output/i })).toBeDisabled();
    expect(screen.getByLabelText(/Sample Output/i)).toBeInTheDocument();
  });

  it('fails validation when Native enforcement is selected without a JSON schema', async () => {
    const onSubmitSpy = vi.fn();
    render(
      <Harness
        evalType={EvalTypeENUM.JSON_REQUIRED_CLOSE}
        expectedJson={{ ok: true }}
        onSubmitSpy={onSubmitSpy}
      />,
      { wrapper: makeWrapper() },
    );

    fireEvent.click(screen.getByRole('button', { name: /Native structured output/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await screen.findByText(/JSON Schema is required when enforcement is Native/i);
    expect(onSubmitSpy).not.toHaveBeenCalled();
  });
});
