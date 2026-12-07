---
id: backtracking-pattern
version: 1
---

# Recognising backtracking

When a problem asks for **all** solutions, or to **count** arrangements, or to find **any** arrangement satisfying a set of
constraints, and the input is small, the intended solution is usually a systematic search: backtracking. Recognising it
quickly, picking the right search shape, and pruning well are the skills.

## The cues

- Words like **all**, **every**, **generate**, **list**, **how many ways to arrange**.
- **Small inputs**: n around 10 to 20. Exponential algorithms are only acceptable at those sizes, so small limits are a
  strong hint.
- **Constraint puzzles**: placing pieces, filling grids, assigning items to slots so rules hold.
- Not a cue: "the number of ways" with large n (hundreds or more). That's usually dynamic programming.

## The three shapes

| Shape        | Choice at each step                 | Leaves         | Typical use                                    |
| ------------ | ----------------------------------- | -------------- | ---------------------------------------------- |
| subsets      | include or skip item i              | $2^n$          | subsets with a property, partitions            |
| combinations | next item from a start index onward | $\binom{n}{k}$ | k-element selections, sums with each item once |
| permutations | any unused item                     | $n!$           | orderings, arrangements                        |

And a fourth, **placement**: one decision per row, slot or cell, checked against constraints (N-queens-like puzzles,
sudoku, assigning tasks to workers).

## The template

```python
def search(s):
    if complete(s):
        record(s)
        return
    for choice in options(s):
        if not allowed(s, choice):
            continue                         # prune as early as possible
        apply(s, choice)
        search(s)
        undo(s, choice)                      # restore exactly what apply changed
```

## Pruning

Pruning is what makes backtracking fast in practice:

- **Feasibility**: stop when the partial solution already breaks a rule (sum too large with non-negative values, two queens
  attacking).
- **Bounds**: stop when even the best completion can't succeed (not enough items left to reach size k; remaining sum too
  small).
- **Constraint sets**: keep `used_row`, `used_col`, `used_diag` lists (or sets) so checking a choice is $O(1)$ instead of scanning
  everything placed so far.
- **Ordering**: try the most constrained position first, or sort items so pruning triggers sooner.

## Duplicates and determinism

- With repeated values, sort first and skip equal values **at the same depth** (`if i > start and a[i] == a[i - 1]:
continue`) to avoid listing the same combination twice.
- Exploring options in increasing order produces results in lexicographic order, which makes outputs deterministic.

## Estimating cost

Multiply the branching factor by the depth: 20 items with include/skip is $2^{20} \approx 10^6$ leaves (fine); permutations of
12 items is $12! \approx 4.8 \times 10^8$ (too slow without heavy pruning).

> [!question]- "Count the ways to split 16 numbers into two groups with equal sums." Backtracking or DP?
> With 16 numbers, $2^{16} = 65{,}536$ subsets: backtracking (or bitmask enumeration) is fine. With hundreds of numbers and
> small values, a subset-sum DP would be the tool.

## Key takeaways

- Cues: all/every/generate/count arrangements, constraint puzzles, and small n.
- Shapes: subsets (2^n), combinations (start index), permutations (used array), placements (one decision per slot).
- Choose, explore, undo; prune with feasibility checks, bounds and O(1) constraint sets.
- Sort and skip equal values at the same depth to avoid duplicate results.
- Estimate leaves × work per leaf before committing.
