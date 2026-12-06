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
- **Finding p**: `upper_bound` on the sorted end times (touching bookings are allowed, hence `<=`).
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

Using `lower_bound`, which forbids touching bookings (`[1, 4)` and `[4, 7)` would no longer combine in example 1).
Sorting by start time, which makes the compatible requests not a prefix. Using `int` for totals: up to $10^5$ requests of
$10^9$ each.

```cpp
long long maxEarnings(vector<vector<int>> requests) {
    sort(requests.begin(), requests.end(), [](const vector<int>& a, const vector<int>& b) { return a[1] < b[1]; });
    int n = requests.size();
    vector<int> ends(n);
    for (int i = 0; i < n; i++) ends[i] = requests[i][1];
    vector<long long> best(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        const auto& r = requests[i - 1];
        int p = upper_bound(ends.begin(), ends.end(), r[0]) - ends.begin();
        best[i] = max(best[i - 1], best[p] + r[2]);
    }
    return best[n];
}
```
