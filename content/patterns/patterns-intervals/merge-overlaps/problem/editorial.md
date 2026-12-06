## Intuition

Summing each lamp's length counts overlapping light more than once. Merge the lit stretches into disjoint blocks first;
then the lit length is just the sum of the blocks' lengths.

## Algorithm

1. Sort lamps by their start.
2. Keep a current block. For each lamp, if it starts at or before the block's end, extend the end to
   `max(end, lamp end)`; otherwise add the finished block's length to the total and start a new block.
3. Add the last block.

## Why it's correct

After sorting by start, a lamp that doesn't reach the current block can't reach any earlier block, so each block is complete
when a gap appears. Blocks are disjoint and together cover exactly the lit points, so their lengths add up to the answer.
Touching stretches can be merged or not without changing the total.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(1)$ beyond sorting.

## Common mistakes

Replacing the block end with the lamp's end instead of the maximum (a lamp nested inside a longer one would cut the block
short). Summing the raw lamp lengths, which can overflow `int` as well as double-count; the merged total is at most
$2 \times 10^9$, right at the edge of `int`, so `long long` is the safe choice.

```cpp
long long litLength(vector<vector<int>> lamps) {
    sort(lamps.begin(), lamps.end());
    long long total = 0;
    bool open = false;
    long long curStart = 0, curEnd = 0;
    for (const auto& l : lamps) {
        if (open && l[0] <= curEnd) {
            curEnd = max(curEnd, (long long)l[1]);
        } else {
            if (open) total += curEnd - curStart;
            curStart = l[0];
            curEnd = l[1];
            open = true;
        }
    }
    if (open) total += curEnd - curStart;
    return total;
}
```
