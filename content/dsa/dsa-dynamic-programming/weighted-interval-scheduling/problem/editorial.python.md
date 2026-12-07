## Intuition

Greedy rules fail here: the highest-paying request can block two smaller ones worth more together, and earliest-end-first
ignores pay entirely. Instead decide, for each request, whether to accept it, and remember the best result for every
prefix of requests sorted by end time.

## The DP

Sort requests by end time.

- **State**: `best[i]` = most pay using only the first `i` requests.
- **Transition**: reject request `i` (`best[i-1]`) or accept it. If accepted, every other accepted request must end by
  its start; in end-sorted order those are exactly the first `p` requests, where `p` = number of end times `<= start_i`.
  So `best[i] = max(best[i-1], best[p] + pay_i)`.
- **Finding p**: `bisect_right` on the sorted end times (touching bookings are allowed, hence `<=`).
- **Answer**: `best[n]`.

## Why it's correct

Consider the best set from the first `i` requests. If it excludes request `i`, it is a valid set from the first `i - 1`,
so its value is at most `best[i-1]`. If it includes request `i`, its other requests all end by `start_i`, so they come from
the first `p` requests and are worth at most `best[p]`. Both options are achievable, so the maximum is exact. Since
`end > start`, request `i` itself is never among the first `p`, so `p < i` and `best[p]` is already computed.

## Complexity

- Time: $O(n \log n)$: sorting and one binary search per request.
- Space: $O(n)$.

## Common mistakes

Using `bisect_left`, which forbids touching bookings (`[1, 4)` and `[4, 7)` would no longer combine in example 1).
Sorting by start time, which makes the compatible requests not a prefix.

```python
import bisect


def max_earnings(requests: list[list[int]]) -> int:
    requests = sorted(requests, key=lambda r: r[1])
    ends = [r[1] for r in requests]
    best = [0] * (len(requests) + 1)  # best[i] = max pay using the first i requests (by end time)
    for i, (start, _end, pay) in enumerate(requests, 1):
        # Requests ending by this one's start are compatible; they form the prefix of length p.
        p = bisect.bisect_right(ends, start)
        best[i] = max(best[i - 1], best[p] + pay)
    return best[-1]
```
