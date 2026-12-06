---
id: recurrences
version: 1
---

# Solving recurrences

The running time of a recursive algorithm is naturally described by a **recurrence**: an equation that expresses the
time for size $n$ in terms of the time for smaller sizes. Turning that into a Big-O answer is a skill interviewers
expect for divide-and-conquer code. You don't need formal proofs, just three reliable techniques.

## Writing the recurrence

Read it straight off the code: one term per recursive call, plus the work done outside the calls.

| Algorithm                                  | Recurrence                      |
| ------------------------------------------ | ------------------------------- |
| Binary search                              | $T(n) = T(n/2) + O(1)$          |
| Merge sort                                 | $T(n) = 2T(n/2) + O(n)$         |
| Visiting every node of a balanced tree     | $T(n) = 2T(n/2) + O(1)$         |
| Naive Fibonacci                            | $T(n) = T(n-1) + T(n-2) + O(1)$ |
| Removing one element per call, linear work | $T(n) = T(n-1) + O(n)$          |

Plus a base case, usually $T(1) = O(1)$.

## Technique 1: unrolling

Substitute the recurrence into itself until a pattern appears.

$T(n) = T(n-1) + n = T(n-2) + (n-1) + n = \dots = 1 + 2 + \dots + n = O(n^2)$.

This is the cost of, for example, a quicksort whose pivot is always the smallest element.

## Technique 2: the recursion tree

Draw the calls as a tree, write the non-recursive work at each node, sum each level, then add up the levels.

For $T(n) = 2T(n/2) + n$:

| Level      | Calls | Work per call | Level total |
| ---------- | ----- | ------------- | ----------- |
| 0          | 1     | $n$           | $n$         |
| 1          | 2     | $n/2$         | $n$         |
| 2          | 4     | $n/4$         | $n$         |
| …          | …     | …             | …           |
| $\log_2 n$ | $n$   | 1             | $n$         |

$\log_2 n + 1$ levels of $n$ each: $O(n \log n)$.

For $T(n) = 2T(n/2) + 1$, the level totals are $1, 2, 4, \dots, n$: a doubling series dominated by its last term, so
$O(n)$. The bottom level (the leaves) dominates.

## Technique 3: the master theorem (informal)

For recurrences of the form

$$T(n) = a\,T(n/b) + O(n^d)$$

($a$ subproblems, each of size $n/b$, plus $O(n^d)$ work to split and combine), compare $a$ with $b^d$:

| Case      | Meaning                        | Result            |
| --------- | ------------------------------ | ----------------- |
| $a < b^d$ | the top level's work dominates | $O(n^d)$          |
| $a = b^d$ | every level does the same work | $O(n^d \log n)$   |
| $a > b^d$ | the leaves dominate            | $O(n^{\log_b a})$ |

Checks:

- Binary search: $a = 1, b = 2, d = 0$; $1 = 2^0$: $O(\log n)$.
- Merge sort: $a = 2, b = 2, d = 1$; $2 = 2^1$: $O(n \log n)$.
- Tree visit: $a = 2, b = 2, d = 0$; $2 > 1$: $O(n^{\log_2 2}) = O(n)$.
- Three calls on halves with linear work: $a = 3, b = 2, d = 1$; $3 > 2$: $O(n^{\log_2 3}) \approx O(n^{1.58})$.

> [!warning] Know when it doesn't apply
> The master theorem needs subproblems of **equal size $n/b$**. $T(n) = T(n-1) + O(1)$ or naive Fibonacci's
> $T(n-1) + T(n-2)$ shrink by subtraction, not division: unroll them or draw the tree instead. Fibonacci's tree has
> exponentially many nodes, so it is exponential.

> [!question]- What is T(n) = 4T(n/2) + n?
> $a = 4 > 2^1$, so the leaves dominate: $O(n^{\log_2 4}) = O(n^2)$.

## Key takeaways

- Write one term per recursive call plus the work outside them.
- Unroll subtractive recurrences: $T(n-1) + O(n)$ is $O(n^2)$, $T(n-1) + O(1)$ is $O(n)$.
- Recursion tree: sum the work per level, then over the levels.
- Master theorem for $aT(n/b) + O(n^d)$: compare $a$ with $b^d$ (top dominates, balanced with a $\log n$, or leaves
  dominate).
- Binary search $O(\log n)$, merge sort $O(n \log n)$, two half-size calls with $O(1)$ work $O(n)$.
