## Intuition

Only the best `k` players matter. Keep them in a heap whose top is the **worst** of the kept players; whenever the heap
grows past `k`, evict that top. At the end the heap holds exactly the top `k`.

## Algorithm

1. Define `better(a, b)`: higher score, or equal score and smaller index.
2. Keep a min-heap of `(score, -index)` tuples: its top is the lowest score, and among equal scores the latest registration, which is the worst-ranked player.
3. Push each player; pop when the size exceeds `k`.
4. Pop all (worst first) and reverse to get first place first.

## Why it's correct

Invariant: after processing players `0..i`, the heap holds the best `min(k, i + 1)` of them. Adding player `i + 1` gives
`k + 1` candidates for the new top `k`; the worst of them can't be in it, and it is exactly the heap's top. The
key includes the tie rule, so "worst" is unambiguous.

## Complexity

- Time: $O(n \log k)$.
- Space: $O(k)$.

## Common mistakes

Pushing scores only, which ignores the registration tie-break. Getting the key backwards, so the
heap evicts the best player. Forgetting to reverse the popped order.

```python
import heapq


def top_scorers(scores: list[int], k: int) -> list[int]:
    # A player ranks higher with a higher score, then a smaller index. Keyed by (score, -index), the
    # min-heap's top is the worst-ranked player kept: the one to evict.
    kept = []
    for i, s in enumerate(scores):
        heapq.heappush(kept, (s, -i))
        if len(kept) > k:
            heapq.heappop(kept)
    result = []
    while kept:  # pops from worst to best
        result.append(-heapq.heappop(kept)[1])
    return result[::-1]
```
