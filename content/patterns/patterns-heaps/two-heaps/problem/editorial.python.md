## Intuition

Sorting each window costs $O(k \log k)$ per window, up to $10^{10}$ operations in total. Keep the window split into a lower
and an upper half in two heaps, so the median is always at the tops. Sliding the window inserts one reading and removes one;
insertion is easy, and removal uses **lazy deletion** because a heap can't delete from the middle.

## The structure

- `low` (max-heap) holds the lower half, `high` (min-heap) the upper half, with every value in `low` `<=` every value in
  `high`.
- Live sizes are tracked separately (`low_size`, `high_size`) and kept so that `low_size` equals `high_size` or exceeds it by one.
- `pending[x]` counts copies of `x` that left the window but are still physically in a heap.

**Insert** `x`: push it into `low` if `x <= low.top()`, otherwise into `high`; rebalance.

**Erase** `x`: increment `pending[x]` and decrement the live size of the half it belongs to (`x <= low.top()` means the lower
half). If it is on top, prune that heap. Rebalance.

**Prune** a heap: while its top is pending, pop it and decrement its pending count.

**Rebalance**: move one top across if the live sizes drift, then prune the heap that lost its top so the next top is live.

**Median**: `low.top()` for odd `k`, otherwise the average of both tops as doubles.

## Why it's correct

The invariants (ordering between halves and balanced live sizes) are restored after every operation, and the tops of both
heaps are always live after pruning, so they are the true middle elements of the window. Stale values deep inside a heap are
never read; they are removed when they surface. A value counted as pending is erased from the half whose ordering
condition it satisfies, which is the half it was inserted into, because equal values are routed the same way on insertion.

## Complexity

- Time: $O(n \log n)$ in the worst case (each reading is pushed and popped a constant number of times).
- Space: $O(n)$.

## Common mistakes

Balancing with `len(heap)` instead of live sizes. Forgetting to prune after moving a top across, which can leave a stale value on top.

```python
import heapq
from collections import defaultdict


def window_medians(readings: list[int], k: int) -> list[float]:
    low = []  # lower half, negated (a max-heap)
    high = []  # upper half (a min-heap)
    pending = defaultdict(int)  # values waiting to be removed
    sizes = [0, 0]  # live sizes of low and high (heaps may still hold pending values)

    def prune(heap: list, sign: int) -> None:  # pop pending values sitting on top
        while heap and pending[sign * heap[0]]:
            pending[sign * heap[0]] -= 1
            heapq.heappop(heap)

    def rebalance() -> None:  # keep sizes[0] == sizes[1] or sizes[0] == sizes[1] + 1
        if sizes[0] > sizes[1] + 1:
            heapq.heappush(high, -heapq.heappop(low))
            sizes[0] -= 1
            sizes[1] += 1
            prune(low, -1)
        elif sizes[0] < sizes[1]:
            heapq.heappush(low, -heapq.heappop(high))
            sizes[1] -= 1
            sizes[0] += 1
            prune(high, 1)

    def insert(x: int) -> None:
        if not low or x <= -low[0]:
            heapq.heappush(low, -x)
            sizes[0] += 1
        else:
            heapq.heappush(high, x)
            sizes[1] += 1
        rebalance()

    def erase(x: int) -> None:
        pending[x] += 1
        if x <= -low[0]:  # x lives in the lower half
            sizes[0] -= 1
            if x == -low[0]:
                prune(low, -1)
        else:
            sizes[1] -= 1
            if high and x == high[0]:
                prune(high, 1)
        rebalance()

    def median() -> float:
        return float(-low[0]) if k % 2 else (-low[0] + high[0]) / 2

    for x in readings[:k]:
        insert(x)
    result = [median()]
    for i in range(k, len(readings)):
        insert(readings[i])
        erase(readings[i - k])
        result.append(median())
    return result
```
