import { liveQuery } from 'dexie';
import { useEffect, useState, type DependencyList } from 'react';

/**
 * Runs a Dexie query and re-runs it whenever the tables it read change (in this tab or another).
 * Returns `initial` until the first result arrives.
 */
export function useLiveQuery<T, I = T>(query: () => Promise<T>, deps: DependencyList, initial: I): T | I {
  const [value, setValue] = useState<{ deps: DependencyList; value: T } | null>(null);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue({ deps, value: v }),
      error: (e) => console.error('live query failed', e),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  // A result from before the deps changed belongs to another query.
  const fresh = value && value.deps.length === deps.length && value.deps.every((d, i) => Object.is(d, deps[i]));
  return fresh ? value.value : initial;
}
