## Intuition

After each submission we need the sum of the `k` largest scores. Re-sorting is $O(n \log n)$ per step. Instead, keep
the current top `k` in a **min**-heap: its top is the weakest podium score, which is exactly the one a better newcomer
replaces. Maintain the sum of the heap alongside it.

## Algorithm

For each score `s`:

1. Push `s` and add it to `sum`.
2. If the heap has more than `k` scores, subtract the top (the smallest) from `sum` and pop it.
3. Record `sum`.

## Why it's correct

Invariant: after each step the heap holds the `min(k, i + 1)` largest scores seen so far, and `sum` is their total.
Adding `s` gives `k + 1` candidates for the top `k`; the smallest of them can't be in the new top `k`, and it is exactly
the heap's top. While fewer than `k` scores have arrived, nothing is evicted, so every score counts.

## Complexity

- Time: $O(n \log k)$.
- Space: $O(k)$ for the heap (plus the output).

## Common mistakes

Using a max-heap (negated scores), which evicts the **best** score. Comparing a new score with the heap top before pushing works too, but pushing then popping is
simpler and handles ties correctly.

```python
import heapq


def podium_totals(scores: list[int], k: int) -> list[int]:
    top = []  # min-heap holding the current top k
    total = 0
    result = []
    for s in scores:
        heapq.heappush(top, s)
        total += s
        if len(top) > k:  # evict the smallest of the k + 1
            total -= heapq.heappop(top)
        result.append(total)
    return result
```
