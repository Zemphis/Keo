## Intuition

Checking every stretch is $O(n^2)$ stretches, too many for $10^5$ slots. The number of echoes is **monotone**: adding
a slot to a stretch can only turn a track into an echo (its count reaches 2), never undo one, and removing a slot can
only lose echoes. So "at most `x` echoes" is a classic counting window. "Exactly `k`" is not (shrinking a stretch with
`k` echoes can drop it to `k - 1`), but it is the difference of two "at most" counts:

$$\text{exactly}(k) = \text{at_most}(k) - \text{at_most}(k - 1).$$

## Algorithm

`at_most(x)`, with `at_most(-1) = 0`:

1. Keep `cnt` (plays per track in the window) and `rep` (tracks with `cnt >= 2`).
2. For each `r`, add `tracks[r]`; if its count became 2, `rep += 1`.
3. While `rep > x`, remove `tracks[l]`; if its count dropped to 1, `rep--`; move `l` right.
4. Add `r - l + 1`: every start from `l` to `r` has at most `x` echoes.

The answer is `at_most(k) - at_most(k - 1)`.

## Why it's correct

`rep` changes only when a count crosses between 1 and 2, so it always equals the number of echoes in the window. For
each `r`, the loop leaves `l` at the smallest start whose stretch has at most `x` echoes; by monotonicity every later
start also qualifies and every earlier one doesn't, so `r - l + 1` is exactly the number of qualifying stretches
ending at `r`. Stretches with at most `k` echoes are those with exactly `k` plus those with at most `k - 1`, so the
difference counts exactly `k`.

## Complexity

- Time: $O(n)$ on average: two passes, each adding and removing every slot once.
- Space: $O(n)$ for the count map.

## Common mistake

Trying to slide a single window that keeps "exactly `k`": it either skips valid stretches or counts invalid ones,
because valid starts form a middle range. Other traps: forgetting that a third play of a track is still one echo
(only the 1 → 2 transition matters).

```python
from collections import defaultdict


def at_most(tracks: list[int], limit: int) -> int:
    # Stretches with at most `limit` echoes (tracks appearing at least twice).
    if limit < 0:
        return 0
    count = defaultdict(int)
    echoes = left = total = 0
    for right, t in enumerate(tracks):
        count[t] += 1
        if count[t] == 2:  # this track just became an echo
            echoes += 1
        while echoes > limit:
            count[tracks[left]] -= 1
            if count[tracks[left]] == 1:  # dropped back to a single play
                echoes -= 1
            left += 1
        total += right - left + 1  # every start from left to right is valid
    return total


def count_echo_stretches(tracks: list[int], k: int) -> int:
    return at_most(tracks, k) - at_most(tracks, k - 1)
```
