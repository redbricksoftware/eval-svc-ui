/**
 * Permanently deletes a test case.
 *
 * @warning No confirm-delete UI is provided by this library.
 * Callers MUST present a confirmation dialog before invoking this mutation.
 * Calling `mutate` without a prior confirmation step will immediately and
 * irrecoverably delete the test case.
 */
export declare function useDeleteTestCase(): import('@tanstack/react-query').UseMutationResult<void, unknown, string, unknown>;
//# sourceMappingURL=useDeleteTestCase.d.ts.map