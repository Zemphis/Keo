## Intuition

Checking every window is $O(n^2)$, too slow for $10^5$ minutes. With a prefix array (`prefix[0] = 0`), the window
covering minutes `l` to `end - 1` sums to `prefix[end] - prefix[l]`. It hits the target exactly when
`prefix[l] = prefix[end] - target`, and it is long enough exactly when `end - l >= min_len`, that is
`l <= end - min_len`.

So for each `end` we need the number of **allowed** left ends whose prefix equals `prefix[end] - target`. The allowed
left ends are `0, 1, ..., end - min_len`, a set that grows by exactly one each time `end` grows by one.

## Algorithm

1. Build `prefix` with `n + 1` entries.
2. Keep a hash map `eligible` from prefix value to how many allowed left ends have it.
3. For `end` from `min_len` to `n`:
   - add `prefix[end - min_len]` to `eligible` (the newest allowed left end);
   - add `eligible[prefix[end] - target]` to the answer.

## Why it's correct

Every window corresponds to exactly one pair `(l, end)` with `l < end`. When the loop is at `end`, the map holds
precisely the prefixes of `l = 0 .. end - min_len`, so each counted pair is long enough, and every long-enough pair
with the right sum is counted once, at its own `end`.

## Complexity

- Time: $O(n)$ on average: one insert and one lookup per minute.
- Space: $O(n)$ for the prefix array and the map.

## Common mistake

Inserting `prefix[end]` itself (as in the plain "subarray sum equals k" loop) instead of `prefix[end - min_len]`. That
allows windows of any length, including ones shorter than `min_len`.

```python
from collections import defaultdict


def count_windows(deltas: list[int], target: int, min_len: int) -> int:
    n = len(deltas)
    prefix = [0] * (n + 1)
    for i, d in enumerate(deltas):
        prefix[i + 1] = prefix[i] + d
    # Counts of prefix[l] for every left end l that is at least min_len before the current end.
    eligible = defaultdict(int)
    count = 0
    for end in range(min_len, n + 1):
        eligible[prefix[end - min_len]] += 1  # left end l = end - min_len just became allowed
        count += eligible.get(prefix[end] - target, 0)
    return count
```
