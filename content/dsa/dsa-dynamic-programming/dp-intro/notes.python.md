---
id: dp-intro
version: 1
---

# Intro to dynamic programming

Dynamic programming (DP) has a reputation for being hard, but the core idea is simple: when a recursive solution keeps
solving the **same subproblems** again and again, solve each one **once** and remember the answer. The hard part is
choosing what a subproblem is. This lesson builds that skill on one-dimensional problems.

## The two conditions

DP applies when a problem has:

1. **Optimal substructure**: the answer can be built from answers to smaller instances of the same problem.
2. **Overlapping subproblems**: the same smaller instances come up many times.

Naive Fibonacci shows both: `fib(n)` is built from `fib(n-1)` and `fib(n-2)`, and `fib(n-2)` is computed by both of those
calls, then again by their callees. The recursion tree has exponentially many nodes but only $n + 1$ distinct
subproblems.

## From recursion to memoization to a table

Take a staircase of `n` steps where you may climb 1 or 2 steps at a time. How many different ways reach the top?

**1. Plain recursion.** The last move was either a 1-step from stair `n - 1` or a 2-step from stair `n - 2`:

```python
def ways(n: int) -> int:
    if n == 0:
        return 1            # one way to stand at the bottom: do nothing
    if n < 0:
        return 0
    return ways(n - 1) + ways(n - 2)
```

Correct, but exponential.

**2. Memoization (top-down).** Same recursion, plus a cache. In Python, `functools.cache` (or `lru_cache(None)`) adds
one with a decorator; a dict keyed by the arguments does the same by hand:

```python
from functools import cache


@cache                       # remembers every result: each n is computed once
def ways(n: int) -> int:
    if n == 0:
        return 1
    if n < 0:
        return 0
    return ways(n - 1) + ways(n - 2)
```

Each stair is computed once: $O(n)$ time.

**3. Tabulation (bottom-up).** Fill a table from small to large so every value needed is already there:

```python
dp = [0] * (n + 1)
dp[0] = 1
for i in range(1, n + 1):
    dp[i] = dp[i - 1]
    if i >= 2:
        dp[i] += dp[i - 2]
```

No recursion, so no stack-depth limits, and often faster. Memoization is easier to derive; tabulation is usually what
you hand in.

## Designing a DP: four questions

1. **State**: what does `dp[i]` mean, in one precise sentence? ("the number of ways to stand exactly on stair i")
2. **Transition**: how is `dp[i]` computed from smaller states? (sum over the possible last moves)
3. **Base case**: which states are known directly? (`dp[0] = 1`)
4. **Answer and order**: which entry is the answer, and in what order must entries be filled? (`dp[n]`, increasing i)

If you can't state the meaning of `dp[i]` in a sentence, the transition will be wrong. Write it down first.

> [!tip] Counting vs optimising
> Counting problems **add** over choices ("number of ways"). Optimisation problems take the **min or max** over choices
> ("fewest coins", "largest total"). Feasibility problems take an **or**. The state and choices stay the same.

## Saving space

`dp[i]` above only needs the last two entries, so two variables replace the array: $O(1)$ space. This "keep only what the
transition reads" trick is common.

## Large counts

Counts grow exponentially (the staircase gives Fibonacci numbers), so problems usually ask for the answer **modulo
$10^9 + 7$**. Apply `% MOD` after every addition. Python ints wouldn't overflow, but numbers with thousands of digits make every
addition slow, and the judge expects the reduced value.

> [!question]- With steps of 1, 2 or 3, how many ways reach stair 4?
> 7: dp = 1, 1, 2, 4, 7 for stairs 0 to 4, each the sum of the previous three.

## Key takeaways

- DP = overlapping subproblems + optimal substructure; solve each subproblem once.
- Memoization adds a cache to the recursion; tabulation fills a table in dependency order.
- Design with four questions: state (one sentence), transition, base case, answer and fill order.
- Counting sums over choices, optimising takes min/max; the state stays the same.
- Keep only the entries the transition reads to save space; reduce large counts modulo $10^9 + 7$.
