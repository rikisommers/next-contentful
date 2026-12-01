import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * false on the server and while hydrating, true afterwards (and straight away for
 * components first mounted after hydration, e.g. on client-side navigation).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
