import React from 'react';
import { describe, it, expect, vi } from 'vitest';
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
import { TriggersSection } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/TriggersSection';
import {
  testCaseEditSchema,
  type TestCaseEditForm,
} from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

function Harness({
  testCaseId,
  hasWebhookToken = false,
  scheduleEnabled = false,
  scheduleCron = null,
  webhookEnabled = false,
  onSubmitSpy,
}: {
  testCaseId?: string | undefined;
  hasWebhookToken?: boolean;
  scheduleEnabled?: boolean;
  scheduleCron?: string | null;
  webhookEnabled?: boolean;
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
      evalType: EvalTypeENUM.JSON_EXACT,
      outputFormat: null,
      outputSchema: null,
      outputSample: null,
      outputEnforcement: EvalOutputEnforcementENUM.NONE,
      judgeModelProvider: null,
      judgeModelId: null,
      scheduleEnabled,
      scheduleCron,
      webhookEnabled,
      expectedJson: { ok: true },
      expectedText: null,
      evalPrompt: null,
      models: [{ provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-haiku-5-5' }],
      tags: [],
      enabled: true,
    },
  });
  const cron = useWatch({ control, name: 'scheduleCron' });

  return (
    <form onSubmit={handleSubmit((d) => onSubmitSpy?.(d))}>
      <TriggersSection
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        testCaseId={testCaseId}
        hasWebhookToken={hasWebhookToken}
        nextScheduledRunAt={null}
      />
      <output data-testid="cron-value">{cron ?? ''}</output>
      <button type="submit">Submit</button>
    </form>
  );
}

describe('TriggersSection', () => {
  it('enables schedule, applies cron presets, and requires cron on submit', async () => {
    const onSubmitSpy = vi.fn();
    render(<Harness testCaseId="tc-1" onSubmitSpy={onSubmitSpy} />, { wrapper: makeWrapper() });

    fireEvent.click(screen.getByLabelText(/Run on a schedule/i));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await screen.findByText(/Enter a 5-field cron expression/i);
    expect(onSubmitSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Every 6h' }));
    await waitFor(() => {
      expect(screen.getByTestId('cron-value').textContent).toBe('0 */6 * * *');
    });
  });

  it('shows save-first hint when enabling webhook on an unsaved test case', () => {
    render(<Harness testCaseId={undefined} webhookEnabled />, {
      wrapper: makeWrapper(),
    });
    expect(
      screen.getByText(/Save this test case first to generate a webhook token/i),
    ).toBeInTheDocument();
  });

  it('generates, displays one-time curl snippet, and revokes a webhook token', async () => {
    let revoked = false;
    server.use(
      http.post(`${baseUrl}/test-cases/tc-1/webhook-token/rotate`, () =>
        HttpResponse.json({
          token: 'eval_wh_once_secret',
          webhookPath: '/webhooks/test-cases/tc-1/trigger',
        }),
      ),
      http.delete(`${baseUrl}/test-cases/tc-1/webhook-token`, () => {
        revoked = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    render(<Harness testCaseId="tc-1" webhookEnabled />, {
      wrapper: makeWrapper(),
    });

    fireEvent.click(screen.getByRole('button', { name: /Generate token/i }));

    await screen.findByText(/Copy this token now/i);
    expect(screen.getByText(/eval_wh_once_secret/)).toBeInTheDocument();
    expect(
      screen.getByText(/\/webhooks\/test-cases\/tc-1\/trigger/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Revoke/i }));
    await waitFor(() => {
      expect(revoked).toBe(true);
      expect(screen.queryByText(/Copy this token now/i)).toBeNull();
    });
  });
});
