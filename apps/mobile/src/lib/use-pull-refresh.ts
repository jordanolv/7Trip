import { onlineManager } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Pull-to-refresh state that only follows the user's pull. Bound to a query's isRefetching instead,
 * every background refetch (each visit, each focus) would show the spinner and push the page down.
 *
 * Offline, queries pause until the network is back and their refetch promise stays pending: the
 * spinner is never shown for an offline pull, and stops as soon as the network drops during one.
 */
export function usePullRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  // Ends the pull in progress: stops watching the network and lets go of the spinner.
  const endPull = useRef<(() => void) | null>(null);

  // Leaving the screen while a refetch is paused must not keep a network listener around.
  useEffect(() => () => endPull.current?.(), []);

  const onRefresh = useCallback(() => {
    // A new pull takes over: an older one settling later (cancelled by this refetch, or resumed once
    // back online) must not stop this pull's spinner.
    endPull.current?.();
    if (!onlineManager.isOnline()) {
      void refresh();
      return;
    }
    let ended = false;
    const unsubscribe = onlineManager.subscribe((online) => {
      if (!online) end();
    });
    function end() {
      if (ended) return;
      ended = true;
      unsubscribe();
      if (endPull.current === end) endPull.current = null;
      setRefreshing(false);
    }
    endPull.current = end;
    setRefreshing(true);
    void refresh().finally(end);
  }, [refresh]);

  return { refreshing, onRefresh };
}
