import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { CardStateRow, ReviewLogRow } from '../db/types';
import { useLiveQuery } from '../progress/useLiveQuery';

/** Every scheduled card and the review log of the last `days` days for the current owner, live; null while loading. */
export function useReviewData(days: number): { rows: CardStateRow[]; logs: ReviewLogRow[] } | null {
  const owner = useDataOwner();
  return useLiveQuery(
    async () => {
      const db = localDb();
      const since = new Date(Date.now() - (days + 1) * 86_400_000).toISOString();
      const [rows, logs] = await Promise.all([
        db.card_states.where('owner').equals(owner).toArray(),
        db.review_log
          .where('[owner+review]')
          .between([owner, since], [owner, String.fromCharCode(0xffff)])
          .toArray(),
      ]);
      return { rows, logs };
    },
    [owner, days],
    null,
  );
}
