## Intuition

A squad is a combination of `k` positions, so generate combinations with backtracking. Two rules shape the search:

- picking positions in increasing order makes each squad appear once, already in lexicographic order;
- after picking position `i`, the next pick starts at `i + 2`, which rules out neighbours without any extra check.

## Algorithm

`choose(start, remaining, sum)`:

1. If `remaining == 0`, record the squad when `sum == target`.
2. Otherwise try each position `i` from `start`, as long as enough positions remain for the rest of the squad:
   push `i`, recurse with `start = i + 2`, `remaining - 1`, `sum + skill[i]`, then pop.
3. Prune a pick whose skill already pushes the sum over `target` (skills are non-negative).

## Why it's correct

Every valid squad, written in increasing order, has gaps of at least 2 between consecutive positions, so exactly one
path of the search produces it. The search visits positions in increasing order at every depth, so squads are emitted
in lexicographic order. The two prunings only skip branches that can't contain a valid squad: too few positions
remain, or the sum is already too large.

## Complexity

- Time: at most $\binom{n}{k}$ leaves, each copied in $O(k)$, so $O(2^n \cdot n)$ in the worst case; tiny for
  $n \le 15$.
- Space: $O(n)$ for the recursion, plus the output.

## Common mistake

Continuing from `i + 1` and checking adjacency afterwards works but wastes time; continuing from `i + 1` **without** the
check produces neighbouring runners. Forgetting `cur.pop()` leaks runners into later squads.

```python
def pick_squads(skill: list[int], k: int, target: int) -> list[list[int]]:
    n = len(skill)
    out = []
    cur = []

    def choose(start: int, remaining: int, total: int) -> None:
        if remaining == 0:
            if total == target:
                out.append(cur[:])  # a copy: cur keeps changing
            return
        # Picking `remaining` non-adjacent runners from position i needs n - i >= 2 * remaining - 1.
        for i in range(start, n - 2 * remaining + 2):
            if total + skill[i] > target:  # skills are non-negative, so this branch can't recover
                continue
            cur.append(i)
            choose(i + 2, remaining - 1, total + skill[i])  # skip the neighbour
            cur.pop()

    choose(0, k, 0)
    return out
```
