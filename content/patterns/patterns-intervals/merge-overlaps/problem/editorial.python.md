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
short).

```python
def lit_length(lamps: list[list[int]]) -> int:
    total = 0
    block = None  # current merged block [start, end)
    for start, end in sorted(lamps):  # by start
        if block and start <= block[1]:
            block[1] = max(block[1], end)  # overlaps or touches: extend
        else:
            if block:
                total += block[1] - block[0]  # finish the previous block
            block = [start, end]
    if block:
        total += block[1] - block[0]
    return total
```
