import { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
export interface TestCasesTableProps {
    items: TestCaseDTO[];
    onRowClick: (id: string) => void;
    onRunClick: (id: string) => void;
    /** The test case whose run is being started: no other can be started meanwhile. */
    startingRunOf?: string;
}
export declare function TestCasesTable({ items, onRowClick, onRunClick, startingRunOf }: TestCasesTableProps): import('react').JSX.Element;
//# sourceMappingURL=TestCasesTable.d.ts.map