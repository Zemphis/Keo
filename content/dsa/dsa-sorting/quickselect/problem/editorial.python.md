## Intuition

The answer is one entry of the sorted list of distances. Sorting all of them costs $O(n \log n)$, but quickselect
finds a single order statistic in expected $O(n)$: partition around a random pivot, then continue only on the side
that contains the wanted index.

## Algorithm

1. Compute `dist[i] = |stations[i] - depot|`.
2. Let `target = k - 1` and work on the range `[lo, hi]`.
3. Move a random element to `hi`, Lomuto-partition, and look at the pivot's final index `i`. Return it if `i == target`;
   otherwise shrink the range to the side containing `target`.

`sorted(dist)[k - 1]` (O(n log n)) or `heapq.nsmallest(k, dist)[-1]` (O(n log k)) are fine alternatives in practice.

## Why it's correct

After partitioning, the pivot is at its sorted position and every element left of it is smaller, every element right of
it at least as large. So the element at sorted index `target` is in the side containing `target`, and the same
reasoning applies to that side. The range shrinks every round, so the loop ends.

## Complexity

- Time: $O(n)$ expected (the kept range shrinks geometrically on average); $O(n^2)$ in the very unlikely worst case.
- Space: $O(n)$ for the distances.

## Common mistakes

Using `k` as an index instead of
`k - 1`. With many equal distances, Lomuto partitioning is slower (equal keys all go right) but still correct.

```python
import random


def kth_closest(stations: list[int], depot: int, k: int) -> int:
    dist = [abs(s - depot) for s in stations]
    target = k - 1  # index in sorted order
    while True:
        pivot = random.choice(dist)  # a random pivot makes bad splits unlikely
        smaller = [x for x in dist if x < pivot]
        equal = sum(1 for x in dist if x == pivot)
        if target < len(smaller):
            dist = smaller
        elif target < len(smaller) + equal:
            return pivot
        else:
            target -= len(smaller) + equal
            dist = [x for x in dist if x > pivot]
```
