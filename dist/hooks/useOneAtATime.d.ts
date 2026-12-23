/**
 * What starts something may be clicked again before React has disabled the button: until `done` is
 * called, such a click is left out. A ref, for the state of a mutation is known only after the next render.
 */
export declare function useOneAtATime(): (start: (done: () => void) => void) => void;
//# sourceMappingURL=useOneAtATime.d.ts.map