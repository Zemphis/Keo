## Intuition

This is edit distance with a non-uniform substitution price. The table and its three moves are unchanged; only the cost
of the diagonal move depends on the two letters involved.

## The DP

- **State**: `dp[i][j]` = cheapest way to turn the first `i` letters of `typed` into the first `j` letters of
  `intended`.
- **Transition**: the last step is one of
  - delete `typed[i-1]`: `dp[i-1][j] + delete_cost`;
  - insert `intended[j-1]`: `dp[i][j-1] + insert_cost`;
  - keep or replace: `dp[i-1][j-1] + r`, where `r` is 0 for equal letters, `swap_same_kind` when both are vowels or both
    consonants, and `swap_other_kind` otherwise.
- **Base cases**: `dp[i][0] = i * delete_cost`, `dp[0][j] = j * insert_cost`.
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
automatically.

```python
VOWELS = set("aeiou")


def repair_cost(
    typed: str, intended: str, insert_cost: int, delete_cost: int, swap_same_kind: int, swap_other_kind: int
) -> int:
    n, m = len(typed), len(intended)
    # dp[i][j] = cheapest way to turn typed[:i] into intended[:j]
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = i * delete_cost
    for j in range(m + 1):
        dp[0][j] = j * insert_cost
    for i in range(1, n + 1):
        x = typed[i - 1]
        for j in range(1, m + 1):
            y = intended[j - 1]
            if x == y:
                replace = 0
            else:
                replace = swap_same_kind if (x in VOWELS) == (y in VOWELS) else swap_other_kind
            dp[i][j] = min(
                dp[i - 1][j] + delete_cost,  # delete x
                dp[i][j - 1] + insert_cost,  # insert y
                dp[i - 1][j - 1] + replace,  # keep or replace x with y
            )
    return dp[n][m]
```
