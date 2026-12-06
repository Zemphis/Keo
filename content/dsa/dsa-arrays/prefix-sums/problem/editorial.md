## Intuition

Checking every window is $O(n^2)$, too slow for $10^5$ minutes. With a prefix array (`prefix[0] = 0`), the window
covering minutes `l` to `end - 1` sums to `prefix[end] - prefix[l]`. It hits the target exactly when
`prefix[l] = prefix[end] - target`, and it is long enough exactly when `end - l >= minLen`, that is
`l <= end - minLen`.

So for each `end` we need the number of **allowed** left ends whose prefix equals `prefix[end] - target`. The allowed
left ends are `0, 1, ..., end - minLen`, a set that grows by exactly one each time `end` grows by one.

## Algorithm

1. Build `prefix` with `n + 1` entries in `long long`.
2. Keep a hash map `eligible` from prefix value to how many allowed left ends have it.
3. For `end` from `minLen` to `n`:
   - add `prefix[end - minLen]` to `eligible` (the newest allowed left end);
   - add `eligible[prefix[end] - target]` to the answer.

## Why it's correct

Every window corresponds to exactly one pair `(l, end)` with `l < end`. When the loop is at `end`, the map holds
precisely the prefixes of `l = 0 .. end - minLen`, so each counted pair is long enough, and every long-enough pair
with the right sum is counted once, at its own `end`.

## Complexity

- Time: $O(n)$ on average: one insert and one lookup per minute.
- Space: $O(n)$ for the prefix array and the map.

## Common mistake

Inserting `prefix[end]` itself (as in the plain "subarray sum equals k" loop) instead of `prefix[end - minLen]`. That
allows windows of any length, including ones shorter than `minLen`. Another trap is using `int` for the count: with
$10^5$ minutes there can be about $5 \times 10^9$ matching windows.

```cpp
long long countWindows(const vector<int>& deltas, int target, int minLen) {
    int n = deltas.size();
    vector<long long> prefix(n + 1, 0);
    for (int i = 0; i < n; i++) prefix[i + 1] = prefix[i] + deltas[i];

    unordered_map<long long, int> eligible;
    long long count = 0;
    for (int end = minLen; end <= n; end++) {
        eligible[prefix[end - minLen]]++;
        auto it = eligible.find(prefix[end] - target);
        if (it != eligible.end()) count += it->second;
    }
    return count;
}
```
