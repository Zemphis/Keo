## Intuition

Summing each block from scratch is $O(n \cdot k)$, which can reach $10^{10}$ steps. Neighbouring blocks share all but
two minutes, so keep a running total: when the block moves one minute later, add the new minute and subtract the one
that fell out.

## Algorithm

1. Scan `r` from 0 to `n - 1` and add `noise[r]` to `total`.
2. Once `r >= k`, subtract `noise[r - k]`: the block is now exactly `[r - k + 1, r]`.
3. Once `r >= k - 1` (the first full block), if `total < best`, record `best = total` and the start `r - k + 1`.

## Why it's correct

After step 2, `total` always equals the sum of the `k` minutes ending at `r`, so every block is examined exactly
once. The strict comparison replaces the answer only on a real improvement, so among equal totals the first block
found, the earliest, is kept.

## Complexity

- Time: $O(n)$.
- Space: $O(1)$.

## Common mistake

Using `<=` when comparing, which returns the **last** quietest block instead of the first. Another is starting to
compare before the first block is full (`r < k - 1`), which can pick a "block" with fewer than `k` minutes.

```python
def quietest_start(noise: list[int], k: int) -> int:
    total = sum(noise[:k])
    best, best_start = total, 0
    for r in range(k, len(noise)):
        total += noise[r] - noise[r - k]  # minute r joins, minute r - k leaves
        if total < best:  # strict, so ties keep the earliest block
            best, best_start = total, r - k + 1
    return best_start
```
