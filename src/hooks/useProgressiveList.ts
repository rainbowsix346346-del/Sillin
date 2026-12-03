import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Renders a long list in growing chunks instead of all at once.
 * The first `initial` items mount immediately (so entry animations still play),
 * and more are appended as the user scrolls near the end (IntersectionObserver).
 * Keeps tab switches and re-renders fast with libraries of thousands of tracks.
 */
export function useProgressiveList<T>(items: T[], initial = 40, step = 60) {
  const [limit, setLimit] = useState(initial);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Reset when the list identity shrinks below the current window (new filter, search, etc.)
  useEffect(() => {
    setLimit((prev) => (items.length < prev ? Math.max(initial, items.length) : prev));
  }, [items.length, initial]);

  // A caller may need more rows mounted right away (e.g. a carousel jumping to the end)
  useEffect(() => {
    setLimit((prev) => (initial > prev ? initial : prev));
  }, [initial]);

  const total = items.length;
  const effectiveLimit = Math.max(limit, initial);
  const hasMore = effectiveLimit < total;

  const setSentinel = useCallback(
    (node: HTMLDivElement | null) => {
      sentinelRef.current = node;
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (!node) return;
      if (typeof IntersectionObserver === 'undefined') {
        setLimit(Number.MAX_SAFE_INTEGER);
        return;
      }
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setLimit((prev) => prev + step);
          }
        },
        { rootMargin: '900px 0px' }
      );
      obs.observe(node);
      observerRef.current = obs;
    },
    [step]
  );

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return {
    visible: hasMore ? items.slice(0, effectiveLimit) : items,
    hasMore,
    sentinelRef: setSentinel,
  };
}
