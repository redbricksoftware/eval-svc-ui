import { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
export interface TestCasesTableProps {
    items: TestCaseDTO[];
    onRowClick: (id: string) => void;
    onRunClick: (id: string) => void;
}
export declare function TestCasesTable({ items, onRowClick, onRunClick }: TestCasesTableProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=TestCasesTable.d.ts.map