import { Control, FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface TriggersSectionProps {
    control: Control<TestCaseEditForm>;
    register: UseFormRegister<TestCaseEditForm>;
    setValue: UseFormSetValue<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    testCaseId: string | undefined;
    hasWebhookToken: boolean;
    nextScheduledRunAt: string | null;
    disabled?: boolean;
}
export declare function TriggersSection({ control, register, setValue, errors, testCaseId, hasWebhookToken, nextScheduledRunAt, disabled, }: TriggersSectionProps): import('react').JSX.Element;
//# sourceMappingURL=TriggersSection.d.ts.map