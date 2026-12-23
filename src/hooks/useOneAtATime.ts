import { useCallback, useRef } from 'react';

/**
 * What starts something may be clicked again before React has disabled the button: until `done` is
 * called, such a click is left out. A ref, for the state of a mutation is known only after the next render.
 */
export function useOneAtATime() {
  const isBusy = useRef(false);
  return useCallback((start: (done: () => void) => void): void => {
    if (isBusy.current) return;
    isBusy.current = true;
    start(() => {
      isBusy.current = false;
    });
  }, []);
}
