## Intuition

Turning a box only swaps its sides, so describe each box by (short side, long side). If one box fits in another in any
orientation, it also fits with both written this way. Now a chain needs both coordinates to strictly increase: sort by the
short side, and the chain becomes a strictly increasing subsequence of long sides, with one subtlety for equal short sides.

## Algorithm

1. Normalise every box to `(min, max)`.
2. Sort by short side ascending; for equal short sides, by long side **descending**.
3. Compute the longest strictly increasing subsequence of the long sides with the tails method (`bisect_left`, replace or
   append).

## Why it's correct

After sorting, any chain of nested boxes appears in the sorted order with strictly increasing long sides, so its length is at
most the LIS. Conversely, take an increasing subsequence of long sides: two of its boxes can't have equal short sides,
because equal short sides are sorted with decreasing long sides, which can't increase. So their short sides strictly increase
too, and the subsequence is a valid chain. Hence the LIS length equals the longest chain.

The normalisation is safe: if `(a, b)` fits in `(c, d)` in some orientation, then `min(a, b) < min(c, d)` and
`max(a, b) < max(c, d)` both hold.

## Complexity

- Time: $O(n \log n)$.
- Space: $O(n)$.

## Common mistakes

Sorting equal short sides by long side ascending, which chains boxes of equal width. Using `bisect_right`, which allows equal
long sides (boxes must be strictly smaller). Forgetting to normalise rotations. An $O(n^2)$ DP is correct but too slow for
$10^5$ boxes.

```python
import bisect


def longest_nesting(boxes: list[list[int]]) -> int:
    boxes = [sorted(b) for b in boxes]  # turn each box so it is (short side, long side)
    # Short side ascending; equal short sides by long side descending so they can't chain.
    boxes.sort(key=lambda b: (b[0], -b[1]))
    tails = []  # tails[k] = smallest long side ending a chain of k + 1 boxes
    for _, long_side in boxes:
        i = bisect.bisect_left(tails, long_side)  # strictly increasing
        if i == len(tails):
            tails.append(long_side)
        else:
            tails[i] = long_side
    return len(tails)
```
