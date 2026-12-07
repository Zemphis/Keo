---
id: weighted-interval-scheduling
version: 1
---

# Weighted interval scheduling

Earlier, a greedy rule (earliest end first) chose the **most** non-overlapping intervals. Give each interval a value
(profit, priority, importance) and ask for the **most valuable** non-overlapping set, and that greedy breaks. This
problem is the textbook bridge from greedy to dynamic programming, and it shows a useful trick: using binary search to
find the previous compatible state.

## Greedy fails

Intervals: A = [0, 10) worth 10, B = [0, 4) worth 6, C = [5, 9) worth 6.

- Earliest end first takes B, then C: value 12. Here it happens to win.
- Change C's value to 3: earliest end gives 9, but A alone gives 10.
- Highest value first takes A: 10, which loses to B + C in the first version.

No simple ordering works for every input, because taking an interval has a cost that depends on what it blocks.

## The DP

Sort intervals by **end time**: $I_1, I_2, \dots, I_n$. For each $I_i$, let $p(i)$ be the number of intervals that end
no later than $I_i$ starts. Those are exactly the earlier intervals compatible with it, and because of the sort they form
a prefix $I_1..I_{p(i)}$.

- **State**: `dp[i]` = best total value using only the first `i` intervals.
- **Transition**: interval `i` is either skipped or taken. If taken, nothing overlapping it can be used, which leaves
  exactly the first `p(i)` intervals:

$$dp[i] = \max\big(dp[i-1],\ dp[p(i)] + v_i\big).$$

- **Base case**: `dp[0] = 0`. **Answer**: `dp[n]`.

## Finding p(i) with binary search

The end times are sorted, so $p(i)$ is the number of end times `<= start_i`, which `bisect.bisect_right` finds in $O(\log n)$:

```python
import bisect


def best_value(iv: list[tuple[int, int, int]]) -> int:   # (start, end, value), end exclusive
    iv = sorted(iv, key=lambda x: x[1])
    ends = [e for _, e, _ in iv]
    dp = [0] * (len(iv) + 1)
    for i, (start, _, value) in enumerate(iv, 1):
        p = bisect.bisect_right(ends, start)              # ends <= start
        dp[i] = max(dp[i - 1], dp[p] + value)
    return dp[-1]
```

`p` is always less than `i` (an interval can't end before its own start), so `dp[p]` is ready. Total:
$O(n \log n)$ for sorting plus $n$ binary searches.

Whether touching intervals are compatible decides `bisect_right` (end `<=` start allowed) versus `bisect_left` (end `<`
start required). For half-open intervals `[s, e)`, one ending at 5 and one starting at 5 are compatible.

## Why it's correct

Look at the optimal solution for the first `i` intervals. Either it doesn't use interval `i`, and it is an optimal
solution for the first `i - 1`, or it does, and then all its other intervals end by `start_i`, so they are an optimal
solution for the first `p(i)`. Taking the better of the two cases gives `dp[i]`.

## Recovering the chosen set

Walk back from `i = n`: if `dp[i] == dp[i-1]`, interval `i` can be skipped, go to `i - 1`; otherwise it was taken, record
it and jump to `p(i)`.

> [!tip] The general lesson
> When a greedy choice can block better options, ask "what if I take it, and what if I don't?", and find what state each
> choice leaves. Binary search is a handy way to jump to the right earlier state when the data is sorted.

> [!question]- Sorted by end: [1, 3) worth 5, [2, 5) worth 6, [4, 6) worth 5. What is the best total?
> 10: take [1, 3) and [4, 6). Taking [2, 5) alone gives only 6.

## Key takeaways

- With values, no greedy ordering is safe; use DP.
- Sort by end; `dp[i] = max(dp[i-1], dp[p(i)] + v_i)` where `p(i)` counts intervals ending by `start_i`.
- Find `p(i)` with `bisect_right` on the sorted end times: $O(n \log n)$ overall.
- `bisect_right` vs `bisect_left` decides whether touching intervals are compatible.
- Walk back through `dp` to recover which intervals were chosen.
