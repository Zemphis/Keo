## Intuition

The weights are sorted, so pair sums can be steered: moving the left pointer right increases the sum, moving the right
pointer left decreases it. Start at both ends, record each pair's distance from the target, and move the pointer that
brings the sum toward the target.

## Algorithm

1. `l = 0`, `r = n - 1`, `best = infinity`.
2. While `l < r`: compute `s = weights[l] + weights[r]`, update `best` with `|s - target|`, then move `l`
   right if `s < target`, `r` left if `s > target`, or stop if they are equal.

## Why it's correct

If `s < target`, every pair `(l, j)` with `j < r` has a sum at most `s`, so it is at least as far below the target: the
left weight can't appear in a closer pair and is safely retired. The case `s > target` is symmetric. Every pair is either
examined or ruled out this way, so the minimum is found.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$.

## Common mistakes

Checking all pairs is $O(n^2)$, too slow for $10^5$ weights.

```python
def closest_pair_gap(weights: list[int], target: int) -> int:
    l, r = 0, len(weights) - 1
    best = None
    while l < r:
        s = weights[l] + weights[r]
        gap = abs(s - target)
        if best is None or gap < best:
            best = gap
        if s < target:  # too light: weights[l] can't do better with anyone left
            l += 1
        elif s > target:  # too heavy: weights[r] can't do better
            r -= 1
        else:  # exact match
            break
    return best
```
