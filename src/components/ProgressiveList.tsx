import type { ReactNode } from 'react';
import { useProgressiveList } from '../hooks/useProgressiveList';

interface ProgressiveListProps<T> {
  items: T[];
  initial?: number;
  step?: number;
  children: (visible: T[]) => ReactNode;
}

/** Mounts a long list in chunks as the user scrolls (see useProgressiveList). */
export function ProgressiveList<T>({ items, initial = 40, step = 60, children }: ProgressiveListProps<T>) {
  const { visible, hasMore, sentinelRef } = useProgressiveList(items, initial, step);
  return (
    <>
      {children(visible)}
      {hasMore && (
        <div
          ref={sentinelRef}
          aria-hidden="true"
          data-testid="progressive-sentinel"
          style={{ height: 1, border: 0 }}
        />
      )}
    </>
  );
}
