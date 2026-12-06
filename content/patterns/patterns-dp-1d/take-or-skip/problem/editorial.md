## Intuition

Airing the most valuable slot first can block two neighbours worth more together, so greedy fails. Decide one slot at a
time: for the last slot considered, either skip it or air it, in which case the two slots before it must stay empty.

## The DP

- **State**: `best[i]` = largest revenue using only slots `0..i-1`.
- **Transition**: skip slot `i - 1` (`best[i - 1]`), or air it and use the best from the first `i - 3` slots
  (`offers[i - 1] + best[i - 3]`, with 0 when `i < 3`).
- **Base**: `best[0] = 0`. **Answer**: `best[n]`.

## Why it's correct

Any valid schedule for the first `i` slots either leaves slot `i - 1` empty (so it's a valid schedule for the first `i - 1`)
or airs it (so slots `i - 3` and `i - 2` are empty and the rest is a valid schedule for the first `i - 3`). The recurrence
takes the better of the two best possibilities.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$, or $O(1)$ by keeping only the last three values.

## Common mistakes

Using the "no two adjacent" recurrence (`best[i - 2]`), which allows ads only one slot apart. Starting with the largest
offer. Using `int`: $10^5$ offers of $10^9$ total up to about $3 \times 10^{13}$.

```cpp
long long bestAdRevenue(const vector<int>& offers) {
    int n = offers.size();
    vector<long long> best(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long air = offers[i - 1] + (i >= 3 ? best[i - 3] : 0);
        best[i] = max(best[i - 1], air);
    }
    return best[n];
}
```
