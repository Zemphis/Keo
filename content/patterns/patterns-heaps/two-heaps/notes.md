---
id: two-heaps
version: 1
---

# Two heaps for medians

The median of a changing collection is awkward: sorting after every change is too slow, and a single heap only gives the
smallest or largest. Two heaps split the values into a **lower half** and an **upper half**, so the middle is always at the
tops. Adding **removals** (for a sliding window) needs one more trick: lazy deletion.

## The structure

- `low`: a **max**-heap holding the smaller half; its top is the largest of the small values.
- `high`: a **min**-heap holding the larger half; its top is the smallest of the large values.
- Invariants: every value in `low` is `<=` every value in `high`, and `low` has the same size as `high` or one more.

The median is `low.top()` when the total count is odd, and the average of the two tops when it's even.

## Inserting

Put the new value on the correct side, then rebalance:

```cpp
if (low.empty() || x <= low.top()) low.push(x); else high.push(x);
if (low.size() > high.size() + 1) { high.push(low.top()); low.pop(); }
else if (high.size() > low.size()) { low.push(high.top()); high.pop(); }
```

Each insert is $O(\log n)$; reading the median is $O(1)$.

## Removing: lazy deletion

A sliding window also **removes** the value that leaves. `priority_queue` can't delete from the middle, so:

1. Record the value as **pending deletion** in a hash map `delayed[x]++`.
2. Adjust the **logical size** of the heap it belongs to (decide by comparing with `low.top()`), since the physical heap still
   contains it.
3. Whenever a pending value reaches the **top** of a heap, actually pop it and decrement its pending count ("prune").
4. Rebalance using the logical sizes, pruning after any move that exposes a new top.

Stale values buried inside a heap don't matter: only the tops are read, and tops are always pruned before use. Each value is
pushed and popped a constant number of times, so a window of size k over n values costs $O(n \log n)$ in the worst case
(heaps can grow with stale entries) and typically $O(n \log k)$.

## Details that bite

- **Even windows**: average with `((double)a + b) / 2`. Adding two large `int`s first overflows.
- **Sizes**: compare logical sizes (counts of live values), not `heap.size()`, once deletion is lazy.
- **Equal values**: comparisons with `<=` keep duplicates consistently on one side; the pending map counts copies.

## Where else it applies

Running medians of a stream (no deletions), the median of each window, balancing two halves for "minimise the sum of
distances to a meeting point", and any "middle of a changing set" question. A `std::multiset` with an iterator to the middle
is an alternative with true deletion, at the cost of trickier iterator bookkeeping.

> [!question]- Values 5, 2, 9 inserted in that order. What do the heaps hold, and what is the median?
> low = {2, 5} (top 5), high = {9}: three values, so the median is low.top() = 5.

## Key takeaways

- Max-heap for the lower half, min-heap for the upper half; sizes equal or `low` one larger.
- Median = `low.top()` (odd count) or the average of both tops (even), computed as a double.
- Insert on the right side, then move one top across if the sizes drift.
- Sliding windows: lazy deletion with a pending map, logical sizes, and pruning tops before reading them.
