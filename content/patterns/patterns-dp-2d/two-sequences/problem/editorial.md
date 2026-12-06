## Intuition

A merge is a sequence of choices, "next song from first" or "next song from second". After `i` songs from `first` and `j`
from `second`, exactly the prefix `merged[0..i+j)` has been produced, so the pair `(i, j)` is the whole state. The last song
of that prefix came from one of the two friends, which splits the count into two smaller ones.

## The DP

- **State**: `ways[i][j]` = number of ways to produce `merged[0..i+j)` using `first[0..i)` and `second[0..j)`.
- **Transition**: `ways[i][j] = [first[i-1] == merged[i+j-1]] · ways[i-1][j] + [second[j-1] == merged[i+j-1]] · ways[i][j-1]`
  (each term only when its index is positive), modulo $10^9 + 7$.
- **Base**: `ways[0][0] = 1`. **Order**: increasing `i`, then `j`. **Answer**: `ways[n][m]`, or 0 if `n + m` isn't the length
  of `merged`.

## Why it's correct

Every merge producing `merged[0..i+j)` ends by taking its last song either from `first` (which then must be `first[i-1]`, and
the rest is a merge counted by `ways[i-1][j]`) or from `second` (counted by `ways[i][j-1]`). These two groups differ in where
the last position came from, so they are disjoint, and every merge falls in one of them. Both cells come earlier in the fill
order.

## Complexity

- Time: $O(n \cdot m)$, about $10^6$ cells.
- Space: $O(n \cdot m)$, reducible to $O(m)$ with one rolling row.

## Common mistakes

Forgetting the length check (the table would happily read past `merged`). Treating equal letters as interchangeable: when both
friends' next song matches, **both** terms are added, because the two choices are different merges. Forgetting the modulus;
with all-equal letters the count is a binomial coefficient that overflows immediately.

```cpp
int countMerges(const string& first, const string& second, const string& merged) {
    const long long MOD = 1000000007;
    int n = first.size(), m = second.size();
    if (n + m != (int)merged.size()) return 0;
    vector<vector<long long>> ways(n + 1, vector<long long>(m + 1, 0));
    ways[0][0] = 1;
    for (int i = 0; i <= n; i++)
        for (int j = 0; j <= m; j++) {
            if (i == 0 && j == 0) continue;
            char last = merged[i + j - 1];
            long long w = 0;
            if (i > 0 && first[i - 1] == last) w += ways[i - 1][j];
            if (j > 0 && second[j - 1] == last) w += ways[i][j - 1];
            ways[i][j] = w % MOD;
        }
    return (int)ways[n][m];
}
```
