---
id: two-sequences
version: 1
---

# DP over two sequences

When a problem compares or combines two strings (or arrays), the natural subproblem is "the answer for a **prefix** of
each". `dp[i][j]` describes the first `i` characters of one and the first `j` of the other, and every transition asks one
question: what happens to the **last** characters?

## The template

1. Define `dp[i][j]` over prefixes `a[0..i)` and `b[0..j)`. Size the table `(n + 1) × (m + 1)` so that row 0 and column 0
   stand for empty prefixes.
2. Fill the base cases: what's the answer when one prefix is empty?
3. Fill by increasing `i`, then `j`; each cell reads `dp[i-1][j]`, `dp[i][j-1]` and/or `dp[i-1][j-1]`.

## Three classic transitions

**Longest common subsequence.** If the last characters match, they can be paired: `dp[i][j] = dp[i-1][j-1] + 1`. Otherwise one
of them is unused: `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`.

**Edit distance** (insert, delete, replace, each cost 1):

$$dp[i][j] = \begin{cases} dp[i-1][j-1] & a_{i-1} = b_{j-1} \\ 1 + \min(dp[i-1][j],\ dp[i][j-1],\ dp[i-1][j-1]) & \text{otherwise} \end{cases}$$

with `dp[i][0] = i` and `dp[0][j] = j` (delete or insert everything).

**Interleaving.** Is (or in how many ways is) `s` a merge of `a` and `b` that keeps each one's order? With `i` letters taken
from `a` and `j` from `b`, the merge so far covers `s[0..i+j)`, and its last letter came from one of the two:

```python
dp[0][0] = 1
for i in range(n + 1):
    for j in range(m + 1):
        if i > 0 and a[i - 1] == s[i + j - 1]:
            dp[i][j] += dp[i - 1][j]                  # last letter from a
        if j > 0 and b[j - 1] == s[i + j - 1]:
            dp[i][j] += dp[i][j - 1]                  # last letter from b
```

Notice there's no third index for the position in `s`: it's determined by `i + j`. Spotting that an index is implied by the
others is a common way to save a dimension.

## Counting versus deciding

The same table answers "is it possible?" (booleans, combined with OR), "how many ways?" (counts, combined with +, usually
modulo a prime) and "what's the best?" (min or max). Counting needs care that each object is counted once: here, two
different sequences of choices produce two different assignments of positions, so the sum never double counts.

## Memory

Each row reads only the previous row, so two rows (or one, updated left to right) give $O(m)$ space.

> [!question]- What is the edit distance between "cat" and "cut"?
> 1: replace the 'a' with a 'u'.

## Key takeaways

- dp[i][j] is the answer for the first i of one sequence and the first j of the other; row and column 0 are empty prefixes.
- Every transition asks what happens to the last characters: matched together, or one of them handled alone.
- An index implied by the others (like the position i + j in the merged string) doesn't need its own dimension.
- The same table can decide, count or optimise; rolling rows give O(m) space.
