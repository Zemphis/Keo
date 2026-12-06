---
id: merge-overlaps
version: 1
---

# Merging intervals

Merging overlapping intervals into disjoint blocks is the most common interval operation, and the first step of many
others: total covered time, free time between bookings, union of ranges. The algorithm is a sort and a single pass; the
details are in the overlap condition and the merge step.

## The algorithm

1. Sort by start.
2. Walk the intervals keeping a **current block** `[curStart, curEnd)`.
3. If the next interval starts **inside** the current block (`start <= curEnd` for half-open intervals that should merge
   when touching, `start < curEnd` if touching ones should stay separate), extend the block: `curEnd = max(curEnd, end)`.
4. Otherwise the block is finished; record it and start a new one.

```cpp
std::sort(iv.begin(), iv.end());
std::vector<std::vector<int>> merged;
for (auto& x : iv) {
    if (!merged.empty() && x[0] <= merged.back()[1])
        merged.back()[1] = std::max(merged.back()[1], x[1]);    // overlaps or touches: extend
    else
        merged.push_back(x);                                    // a gap: new block
}
```

## Why sorting by start is enough

After sorting, a new interval starts no earlier than every previous one. If it doesn't reach the current block, it can't
reach any earlier block either (they all ended before the current block started). So comparing with the **last** block only
is enough, and the pass is linear after sorting: $O(n \log n)$ overall.

## The `max` is essential

A nested interval (`[10, 20)` inside `[0, 100)`) overlaps but ends earlier. Writing `curEnd = end` would shrink the block to
20 and wrongly split off later intervals. Always take the maximum.

## Using merged blocks

- **Total covered length**: sum `end - start` over merged blocks. Summing raw interval lengths counts overlaps twice.
- **Free gaps**: the space between consecutive blocks.
- **Is point `t` covered?**: binary search the merged blocks.

Use `long long` for total lengths when coordinates are large: many long blocks can sum past $2^{31}$.

> [!question]- Merging [5, 7), [1, 3) and [2, 4): what blocks result, and what total length do they cover?
> [1, 4) and [5, 7), covering 3 + 2 = 5.

## Key takeaways

- Sort by start, then extend the last block or start a new one.
- Comparing with the last block suffices once intervals are sorted by start.
- Always extend with `max(curEnd, end)` to handle nested intervals.
- Covered length is the sum over merged blocks, not over the original intervals.
