import { default as React } from 'react';
export interface TestCaseDetailPageProps {
    testCaseId: string | undefined;
    mode?: 'create' | 'edit';
    /**
     * Published whenever the editor tab's unsaved-changes state flips. This page
     * guards its own Back link, but a host that can navigate away by other means
     * (route-level links, a sidebar, its own nav) must block that itself — this
     * is how it learns there is something to block for. `beforeunload` does not
     * fire on in-app navigation.
     */
    onDirtyChange?: (isDirty: boolean) => void;
}
export declare function TestCaseDetailPage({ testCaseId, mode, onDirtyChange, }: TestCaseDetailPageProps): React.JSX.Element;
//# sourceMappingURL=TestCaseDetailPage.d.ts.map