## Intuition

This is edit distance with a non-uniform substitution price. The table and its three moves are unchanged; only the cost
of the diagonal move depends on the two letters involved.

## The DP

- **State**: `dp[i][j]` = cheapest way to turn the first `i` letters of `typed` into the first `j` letters of
  `intended`.
- **Transition**: the last step is one of
  - delete `typed[i-1]`: `dp[i-1][j] + deleteCost`;
  - insert `intended[j-1]`: `dp[i][j-1] + insertCost`;
  - keep or replace: `dp[i-1][j-1] + r`, where `r` is 0 for equal letters, `swapSameKind` when both are vowels or both
    consonants, and `swapOtherKind` otherwise.
- **Base cases**: `dp[i][0] = i * deleteCost`, `dp[0][j] = j * insertCost`.
- **Answer**: `dp[n][m]`.

## Why it's correct

Any repair can be drawn as an alignment of the two words. Its last column is a deleted letter of `typed`, an inserted
letter of `intended`, or a pair (kept or replaced). Removing that column leaves an optimal repair of shorter prefixes,
so trying all three last steps and taking the minimum covers every possibility. Prefixes are filled in increasing order,
so each state's three sources are ready.

## Complexity

- Time: $O(n \cdot m)$, at most $10^6$ cells.
- Space: $O(n \cdot m)$, or $O(m)$ keeping two rows.

## Common mistakes

Charging a replacement for equal letters. Forgetting base cases (an empty `typed` must insert everything). Assuming a
replacement is always better than delete plus insert: when replacements are expensive, the minimum handles that
automatically. The largest possible answer, about $2 \times 10^6$, fits in an `int`.

```cpp
bool isVowel(char c) { return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u'; }

int repairCost(const string& typed, const string& intended, int insertCost, int deleteCost, int swapSameKind,
               int swapOtherKind) {
    int n = typed.size(), m = intended.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1));
    for (int i = 0; i <= n; i++) dp[i][0] = i * deleteCost;
    for (int j = 0; j <= m; j++) dp[0][j] = j * insertCost;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            char x = typed[i - 1], y = intended[j - 1];
            int replace = (x == y) ? 0 : (isVowel(x) == isVowel(y) ? swapSameKind : swapOtherKind);
            dp[i][j] = min({dp[i - 1][j] + deleteCost, dp[i][j - 1] + insertCost, dp[i - 1][j - 1] + replace});
        }
    return dp[n][m];
}
```
