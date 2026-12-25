import { Control, FieldErrors, UseFormSetValue } from 'react-hook-form';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface AdvancedJudgeSectionProps {
    control: Control<TestCaseEditForm>;
    setValue: UseFormSetValue<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
}
export declare function AdvancedJudgeSection({ control, setValue, errors, evalType, disabled, }: AdvancedJudgeSectionProps): import('react').JSX.Element;
//# sourceMappingURL=AdvancedJudgeSection.d.ts.map