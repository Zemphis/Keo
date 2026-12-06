## Intuition

If stalls `l..r` cover the list, any longer stretch containing them does too. So for each right end `r` there is a
latest left end that still works, and it never moves left as `r` grows. That is the shape of a shortest-window
sliding window: expand right until the list is covered, then shrink from the left while it stays covered.

## Algorithm

1. Count `required`, the number of types with `need[t] > 0`.
2. Keep `have[t]` (units of type `t` in the window) and `met` (types whose need is covered).
3. For each `r`: add `stock[r]` to `have[type[r]]`; if that type went from short to covered, `met++`.
4. While `met == required`: record `r - l + 1`, remove stall `l` (if its type drops from covered to short, `met--`),
   and move `l` right.
5. Return the best length, or `-1` if no window was ever valid.

## Why it's correct

At every step `met == required` exactly when the window covers the list, because `met` changes only when a type
crosses its threshold. For each `r`, the inner loop records every valid window ending at `r` until the window stops
being valid, so it records the shortest one; and no shorter valid window can start left of the final `l`, since
those were already shrunk past or recorded for an earlier `r`.

## Complexity

- Time: $O(n + m)$: each stall enters and leaves the window once.
- Space: $O(m)$ for `have`.

## Common mistake

Incrementing `met` with `have[t] == need[t]`. Stock comes in chunks, so the count can jump from below the need to
above it without ever equalling it, and the window is never seen as valid. Compare "covered before" with "covered
after" instead. Also note that `have` can exceed the `int` range only if needs are huge; `long long` keeps it safe.

```cpp
int shortestStretch(const vector<int>& type, const vector<int>& stock, const vector<int>& need) {
    int n = type.size(), m = need.size();
    int required = 0;
    for (int t = 0; t < m; t++)
        if (need[t] > 0) required++;

    vector<long long> have(m, 0);
    int met = 0, best = INT_MAX, l = 0;
    for (int r = 0; r < n; r++) {
        int t = type[r];
        bool before = have[t] >= need[t];
        have[t] += stock[r];
        if (need[t] > 0 && !before && have[t] >= need[t]) met++;

        while (met == required) {
            best = min(best, r - l + 1);
            int u = type[l];
            bool was = have[u] >= need[u];
            have[u] -= stock[l];
            if (need[u] > 0 && was && have[u] < need[u]) met--;
            l++;
        }
    }
    return best == INT_MAX ? -1 : best;
}
```
