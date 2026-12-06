---
id: dp-strings
version: 1
---

# Edit distance and sequence alignment

How different are two strings? Spell checkers, `diff`, DNA comparison and fuzzy search all answer that with **edit
distance**: the cheapest way to turn one string into the other using insertions, deletions and substitutions. It is the
classic two-sequence DP, and once you know it, many string problems become small variations.

## The operations

To turn `a` into `b` you may:

- **insert** a character (cost `ins`),
- **delete** a character (cost `del`),
- **substitute** one character for another (cost `sub`), and
- keep a matching character for free.

With all costs equal to 1 this is the **Levenshtein distance**. "kitten" → "sitting" costs 3: substitute k → s,
substitute e → i, insert g.

## The DP

- **State**: `dp[i][j]` = minimum cost to turn the first `i` characters of `a` into the first `j` characters of `b`.
- **Transition**: look at the last characters, `a[i-1]` and `b[j-1]`. The last step of an optimal edit is one of:

$$dp[i][j] = \min \begin{cases} dp[i-1][j] + \text{del} & \text{delete } a[i-1] \\ dp[i][j-1] + \text{ins} & \text{insert } b[j-1] \\ dp[i-1][j-1] + \text{cost}(a[i-1], b[j-1]) & \text{match (0) or substitute} \end{cases}$$

- **Base cases**: turning a prefix into the empty string deletes everything, `dp[i][0] = i · del`; building a prefix from
  nothing inserts everything, `dp[0][j] = j · ins`.
- **Answer**: `dp[n][m]`.

```cpp
int editDistance(const std::string& a, const std::string& b, int ins, int del, int sub) {
    int n = a.size(), m = b.size();
    std::vector<std::vector<int>> dp(n + 1, std::vector<int>(m + 1));
    for (int i = 0; i <= n; i++) dp[i][0] = i * del;
    for (int j = 0; j <= m; j++) dp[0][j] = j * ins;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            int same = (a[i - 1] == b[j - 1]) ? 0 : sub;
            dp[i][j] = std::min({dp[i - 1][j] + del, dp[i][j - 1] + ins, dp[i - 1][j - 1] + same});
        }
    return dp[n][m];
}
```

$O(nm)$ time. With uniform costs, the base cases are just `i` and `j`.

## Why the three cases cover everything

Line up the two strings as an **alignment**: each character of `a` is either deleted or paired with a character of `b`,
each character of `b` is either inserted or paired, and pairs don't cross. The last column of any alignment is either
`a[i-1]` alone (a deletion), `b[j-1]` alone (an insertion), or the two paired (a match or substitution). Removing that
column leaves an alignment of shorter prefixes, which is exactly a smaller state.

## Custom costs

Real applications price operations differently: a keyboard-aware spell checker charges less for substituting
neighbouring keys; DNA alignment charges less for similar bases. The DP doesn't change, only the `cost(x, y)` function
for the diagonal and the `ins`/`del` constants. When insert and delete are cheap compared with substitution, the
algorithm will happily delete and re-insert instead of substituting.

## Substring versus subsequence

Two similar-looking tables, easy to confuse:

| Question                                  | Match transition   | Mismatch                      | Answer                         |
| ----------------------------------------- | ------------------ | ----------------------------- | ------------------------------ |
| Longest common **subsequence**            | `dp[i-1][j-1] + 1` | `max(dp[i-1][j], dp[i][j-1])` | `dp[n][m]`                     |
| Longest common **substring** (contiguous) | `dp[i-1][j-1] + 1` | `0` (the run is broken)       | the **maximum** over all cells |

For the substring version, `dp[i][j]` means "length of the common run **ending exactly** at `a[i-1]` and `b[j-1]`", so a
mismatch resets it.

## Recovering the edits

Start at `dp[n][m]` and step back to whichever neighbour produced the value (up = delete, left = insert, diagonal =
match/substitute) until you reach `dp[0][0]`. Reversing those steps gives the edit script. This needs the full table.

> [!question]- With unit costs, what is the edit distance from "flaw" to "lawn"?
> 2: delete the f, insert an n.

## Key takeaways

- `dp[i][j]` = cheapest edit of `a`'s first `i` characters into `b`'s first `j`.
- Three last steps: delete (up), insert (left), match/substitute (diagonal).
- Base cases: `dp[i][0] = i · del`, `dp[0][j] = j · ins`.
- Custom costs change only the cost function, not the table.
- Longest common substring resets on mismatch and takes the maximum over the table; subsequence doesn't reset.
