## Intuition

If a stretch breaks the rule, every longer stretch containing it breaks it too, and every shorter piece of a valid
stretch is valid. That is exactly the setting for a variable sliding window: grow on the right, and when the rule
breaks, shrink from the left until it holds again.

## Algorithm

1. Keep `cnt[artist]` for the songs in the window `[l, r]`.
2. For each `r`, add `artists[r]`.
3. While `cnt[artists[r]] > k`, remove `artists[l]` and move `l` right.
4. Record `r - l + 1`.

## Why it's correct

Before song `r` was added the window was valid, so only `artists[r]` can now exceed `k`, and removing songs from the
left eventually removes one of its plays. After step 3, `l` is the smallest start for which `[l, r]` is valid (a smaller
start would include the extra play). So step 4 sees the longest valid stretch ending at every `r`.

## Complexity

- Time: $O(n)$ on average: each song enters and leaves the window once.
- Space: $O(n)$ for the count map in the worst case.

## Common mistake

Checking `cnt[artists[l]] > k` in the while condition, or shrinking by only one step with an `if`. When the over-played
artist is far to the right of `l`, several songs must leave before the window is valid again.

```python
from collections import defaultdict


def longest_varied(artists: list[int], k: int) -> int:
    count = defaultdict(int)  # plays per artist inside the window
    left = best = 0
    for right, a in enumerate(artists):
        count[a] += 1
        # Only the artist just added can be over the limit.
        while count[a] > k:
            count[artists[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best
```
