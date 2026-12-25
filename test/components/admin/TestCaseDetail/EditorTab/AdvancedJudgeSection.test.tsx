import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { http, HttpResponse } from 'msw';
import {
  EvalOutputEnforcementENUM,
  EvalProviderENUM,
  EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';
import { server } from '../../../../setup';
import { baseUrl } from '../../../../msw-handlers';
import { makeWrapper } from '../../../../test-utils';
import { AdvancedJudgeSection } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/AdvancedJudgeSection';
import {
  testCaseEditSchema,
  type TestCaseEditForm,
} from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

function Harness({
  evalType = EvalTypeENUM.JSON_REQUIRED_CLOSE,
  judgeModelProvider = null,
  judgeModelId = null,
}: {
  evalType?: EvalTypeENUM;
  judgeModelProvider?: EvalProviderENUM | null;
  judgeModelId?: string | null;
}) {
  const {
    control,
    setValue,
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
      outputFormat: null,
      outputSchema: null,
      outputSample: null,
      outputEnforcement: EvalOutputEnforcementENUM.NONE,
      judgeModelProvider,
      judgeModelId,
      expectedJson: { ok: true },
      expectedText: null,
      evalPrompt: 'check',
      models: [{ provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-haiku-5-5' }],
      tags: [],
      enabled: true,
    },
  });
  const provider = useWatch({ control, name: 'judgeModelProvider' });
  const modelId = useWatch({ control, name: 'judgeModelId' });

  return (
    <div>
      <AdvancedJudgeSection
        control={control}
        setValue={setValue}
        errors={errors}
        evalType={evalType}
      />
      <output data-testid="judge-state">
        {JSON.stringify({ provider, modelId })}
      </output>
    </div>
  );
}

describe('AdvancedJudgeSection', () => {
  const richCatalog = {
    providers: [
      {
        provider: EvalProviderENUM.ANTHROPIC,
        configured: true,
        models: [
          { modelId: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
          { modelId: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
        ],
      },
      {
        provider: EvalProviderENUM.OPENAI,
        configured: true,
        models: [
          { modelId: 'gpt-6-luna', label: 'GPT-6 Luna' },
          { modelId: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
        ],
      },
    ],
  };

  it('starts collapsed and shows default judge summary when expanded', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(richCatalog)),
    );
    render(<Harness />, { wrapper: makeWrapper() });

    const toggle = screen.getByRole('button', { name: /Advanced/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await screen.findByText(/Use default \(ANTHROPIC \/ claude-sonnet-4-6\)/i);
  });

  it('toggles override, switches provider/model dropdowns, and clears back to null', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(richCatalog)),
    );
    render(<Harness />, { wrapper: makeWrapper() });

    fireEvent.click(screen.getByRole('button', { name: /Advanced/i }));
    const checkbox = await screen.findByRole('checkbox', {
      name: /Override judge model for this test case/i,
    });
    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
      expect(screen.getByLabelText('Model ID')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Provider'), {
      target: { value: EvalProviderENUM.OPENAI },
    });

    await waitFor(() => {
      const state = JSON.parse(
        screen.getByTestId('judge-state').textContent ?? '{}',
      ) as { provider: string | null; modelId: string | null };
      expect(state).toEqual({
        provider: EvalProviderENUM.OPENAI,
        modelId: 'gpt-6-luna',
      });
    });

    fireEvent.click(checkbox);
    await waitFor(() => {
      const state = JSON.parse(
        screen.getByTestId('judge-state').textContent ?? '{}',
      ) as { provider: string | null; modelId: string | null };
      expect(state).toEqual({ provider: null, modelId: null });
    });
  });

  it('auto-expands when an existing override is present', () => {
    render(
      <Harness
        judgeModelProvider={EvalProviderENUM.OPENAI}
        judgeModelId="gpt-6-luna"
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByRole('button', { name: /Advanced/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
