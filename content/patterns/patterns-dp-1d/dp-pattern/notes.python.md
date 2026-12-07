---
id: dp-pattern
version: 1
---

# Recognising dynamic programming

Dynamic programming problems rarely announce themselves. The tell-tale signs are in the **question** (count the ways,
minimise or maximise, decide whether it's possible), in the **structure** (a sequence of choices whose effects overlap),
and in the **constraints** (too big for brute force, small enough for a table). This lesson is a recognition guide and a
recipe for writing the recurrence.

## The cues

- **"How many ways…"**, **"minimum cost…"**, **"maximum value…"**, **"is it possible…"**.
- Choices made one at a time (take or skip, which coin next, where to cut) where **later options depend on earlier
  choices**, so greedy isn't obviously safe.
- The same sub-question comes up repeatedly in a brute-force recursion (overlapping subproblems).
- Constraints like $n \le 10^5$ with a small value range, or $n \le 3000$ or so allowing $O(n^2)$ in Python.

If a greedy choice looks tempting, try a small counterexample first; if greedy fails, DP is usually next.

## The recipe

1. **State**: write, in one sentence, what `dp[i]` (or `dp[i][j]`) means. "The best total using the first i items."
2. **Transition**: express a state through smaller ones by considering the **last decision**.
3. **Base cases**: the smallest states, answered directly.
4. **Order**: fill states so every dependency is ready (usually increasing i).
5. **Answer**: which state (or max over states) is the result.

## The 1-D families

| Family                         | State                                   | Transition                                           |
| ------------------------------ | --------------------------------------- | ---------------------------------------------------- |
| Linear, take or skip           | best using first i items                | `max(dp[i-1], dp[i-gap] + v[i])`                     |
| Counting steps or tilings      | ways to reach i                         | sum of `dp[i - step]`                                |
| Unbounded knapsack (coins)     | best for total w                        | over each item: `dp[w - size] + cost`, loop w upward |
| 0/1 knapsack                   | best for capacity w                     | loop w **downward** for each item                    |
| Longest increasing subsequence | best chain ending at i (or tails array) | from smaller earlier values; `bisect_left` on tails  |

## Recognising the family

- **Positions in a line, each used or not, with a spacing rule**: take or skip.
- **Reaching a total with unlimited copies of each option**: unbounded knapsack.
- **Each item at most once, under a capacity**: 0/1 knapsack.
- **Longest chain where each element must be larger than the last**: LIS (and 2-D variants after sorting).

## Common mistakes

- An unclear state ("dp[i] is the answer for i"): be precise about what is included.
- Wrong loop direction for knapsack: downward for at most once, upward for unlimited.
- Forgetting impossible states: use a sentinel (infinity for minimisation) and don't extend from it.
- Huge counts: Python won't overflow, but numbers with thousands of digits are slow; reduce modulo the given prime at
  every step.

> [!question]- "Minimum number of tiles of sizes 1, 3 and 4 to cover a strip of length n." Which family?
> Unbounded knapsack (minimisation): dp[w] = 1 + min over sizes s of dp[w − s].

## Key takeaways

- Cues: count / min / max / feasible, overlapping choices, constraints that allow a table.
- Recipe: state in one sentence, transition by the last decision, base cases, order, answer.
- 1-D families: take or skip, counting steps, unbounded and 0/1 knapsack, longest increasing subsequence.
- Watch loop direction, impossible states and reducing modulo the prime as you go.
