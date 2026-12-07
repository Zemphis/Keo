---
id: two-heaps
version: 1
---

# Two heaps for medians

The median of a changing collection is awkward: sorting after every change is too slow, and a single heap only gives the
smallest or largest. Two heaps split the values into a **lower half** and an **upper half**, so the middle is always at the
tops. Adding **removals** (for a sliding window) needs one more trick: lazy deletion.

## The structure

- `low`: a **max**-heap holding the smaller half (with `heapq`, store `-x`); its top is the largest of the small values.
- `high`: a **min**-heap holding the larger half; its top is the smallest of the large values.
- Invariants: every value in `low` is `<=` every value in `high`, and `low` has the same size as `high` or one more.

The median is `-low[0]` when the total count is odd, and the average of the two tops when it's even.

## Inserting

Put the new value on the correct side, then rebalance:

```python
if not low or x <= -low[0]:
    heapq.heappush(low, -x)                    # low stores negatives: a max-heap
else:
    heapq.heappush(high, x)
if len(low) > len(high) + 1:
    heapq.heappush(high, -heapq.heappop(low))
elif len(high) > len(low):
    heapq.heappush(low, -heapq.heappop(high))
```

Each insert is $O(\log n)$; reading the median is $O(1)$.

## Removing: lazy deletion

A sliding window also **removes** the value that leaves. `heapq` can't delete from the middle, so:

1. Record the value as **pending deletion** in a dict `delayed[x] += 1`.
2. Adjust the **logical size** of the heap it belongs to (decide by comparing with `-low[0]`), since the physical heap still
   contains it.
3. Whenever a pending value reaches the **top** of a heap, actually pop it and decrement its pending count ("prune").
4. Rebalance using the logical sizes, pruning after any move that exposes a new top.

Stale values buried inside a heap don't matter: only the tops are read, and tops are always pruned before use. Each value is
pushed and popped a constant number of times, so a window of size k over n values costs $O(n \log n)$ in the worst case
(heaps can grow with stale entries) and typically $O(n \log k)$.

## Details that bite

- **Even windows**: average with `(a + b) / 2`. `/` is true division, so 3.5 stays 3.5; `//` would floor it.
- **Sizes**: compare logical sizes (counts of live values), not `len(heap)`, once deletion is lazy.
- **Equal values**: comparisons with `<=` keep duplicates consistently on one side; the pending map counts copies.

## Where else it applies

Running medians of a stream (no deletions), the median of each window, balancing two halves for "minimise the sum of
distances to a meeting point", and any "middle of a changing set" question. A sorted list kept with `bisect.insort`
is an alternative with true deletion, at $O(k)$ per insert or removal: often fast enough for windows up to about $10^4$.

> [!question]- Values 5, 2, 9 inserted in that order. What do the heaps hold, and what is the median?
> low = {2, 5} (top 5), high = {9}: three values, so the median is -low[0] = 5.

## Key takeaways

- Max-heap for the lower half, min-heap for the upper half; sizes equal or `low` one larger.
- Median = `-low[0]` (odd count) or the average of both tops (even), with `/`.
- Insert on the right side, then move one top across if the sizes drift.
- Sliding windows: lazy deletion with a pending map, logical sizes, and pruning tops before reading them.
