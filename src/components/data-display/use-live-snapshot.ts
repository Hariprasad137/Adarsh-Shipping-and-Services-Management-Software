"use client";

import * as React from "react";

/**
 * Polls a server action on an interval and hands back the latest real
 * value, paused while the tab is hidden. This is the "live" mechanism for
 * dashboard tiles/charts — a genuine refetch, not a client-side fake tween.
 * `initialData` (server-rendered) is shown immediately; polling starts
 * after mount so there's never a loading flash on first paint.
 */
export function useLiveSnapshot<T>(
  action: () => Promise<T>,
  initialData: T,
  intervalMs = 25000,
): { data: T; refreshedAt: number; isRefreshing: boolean } {
  const [data, setData] = React.useState(initialData);
  const [refreshedAt, setRefreshedAt] = React.useState(() => Date.now());
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const actionRef = React.useRef(action);
  actionRef.current = action;

  React.useEffect(() => {
    let cancelled = false;

    async function tick() {
      if (document.hidden) return;
      setIsRefreshing(true);
      try {
        const next = await actionRef.current();
        if (!cancelled) {
          setData(next);
          setRefreshedAt(Date.now());
        }
      } catch {
        // Transient poll failure — keep showing the last good snapshot.
      } finally {
        if (!cancelled) setIsRefreshing(false);
      }
    }

    const id = window.setInterval(tick, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [intervalMs]);

  return { data, refreshedAt, isRefreshing };
}
