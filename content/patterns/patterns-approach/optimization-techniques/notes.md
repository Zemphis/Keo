---
id: optimization-techniques
version: 1
---

# Optimising a solution

You have a brute force. Now what? "Think harder" isn't a plan. These are concrete moves that, between them, crack most
interview problems. Try them in turn, out loud, and the interviewer sees systematic problem solving even before you find
the answer.

## Look for bottlenecks, unnecessary work and duplicated work

Profile the brute force in your head:

- **Bottleneck**: the slowest step dominates. If you sort ($O(n \log n)$) and then do an $O(n^2)$ search, improving the
  sort is pointless; fix the search.
- **Unnecessary work**: computing values you then discard. Example: three nested loops over `i`, `j` and `k` to find
  `x[i] + x[j] + x[k] == target`, when the third value is determined by the first two: look it up instead of looping
  over it.
- **Duplicated work**: the same computation repeated. Recomputing each window's sum from scratch is duplicated work
  that a running total removes; recursive calls on the same arguments are duplicated work that memoization removes.

## Solve it by hand

Do the example yourself, quickly, without thinking about algorithms. Given forty numbers and asked for the two closest
values, you won't compare all 780 pairs; you'll roughly put them in order and look at neighbours. Then ask: what did my
brain just do? Very often that's the efficient algorithm (here: sort, then compare adjacent values).

## Simplify, then generalise

Solve an easier version first: smaller alphabet, one dimension instead of two, only distinct values, a fixed small k. Then
adapt. "Do these two words use exactly the same letters?" is easy with letter counts; the same counting idea then
generalises to "which groups of words use the same letters?" or "does this window of text use these letters?".

## Base case and build

Solve for $n = 1$, then $n = 2$ using the answer for $1$, and so on. This often reveals a recursive or DP structure
("permutations of n characters = insert the n-th character into every position of each permutation of n − 1").

## Data structure brainstorm

Run through the toolbox and ask whether each one helps:

| Need                        | Tool                               |
| --------------------------- | ---------------------------------- |
| "Have I seen this?", counts | hash map / set                     |
| Repeated min or max         | heap                               |
| Sorted order, nearest value | sorting, binary search, `std::set` |
| Range sums                  | prefix sums                        |
| Most recent unmatched item  | stack                              |
| Connectivity                | union-find, BFS                    |
| Shared prefixes             | trie                               |

## Precompute, and trade space for time

If a value is needed many times, compute it once: prefix sums, a sorted copy, a hash map of positions, a table of
answers for all small inputs. Spending $O(n)$ memory to turn an $O(n)$ query into $O(1)$ is usually a good deal.

## Know when to stop: the best conceivable runtime

The **best conceivable runtime** (BCR) is the fastest any solution could possibly be. If you must look at every one of
$n$ input values, nothing beats $O(n)$; if you must output $k$ items, nothing beats $O(k)$. It tells you two things:

- if you're above the BCR, there may be room to improve;
- once you reach it, stop optimising time and focus on code quality and space.

## Before and after

```cpp
// Before: does any pair sum to target? O(n^2)
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++)
        if (a[i] + a[j] == target) return true;

// After: the inner loop searched for one specific value (target - a[i]) -> a hash set. O(n)
std::unordered_set<int> seen;
for (int x : a) {
    if (seen.count(target - x)) return true;
    seen.insert(x);
}
```

The move: the inner loop was really a **lookup**, and lookups are what hash sets are for. Spotting "this loop is just a
search" is one of the most common optimisations.

> [!question]- You must count how many of n numbers are divisible by 7. What is the best conceivable runtime?
> $O(n)$: every number has to be examined at least once.

## Key takeaways

- Find bottlenecks, unnecessary work and duplicated work in the brute force.
- Solve a big example by hand and notice what you did; simplify then generalise; build from base cases.
- Brainstorm data structures: hash maps, heaps, sorting, prefix sums, stacks, union-find, tries.
- Precompute and trade memory for speed when values are reused.
- The best conceivable runtime tells you when to stop optimising.
