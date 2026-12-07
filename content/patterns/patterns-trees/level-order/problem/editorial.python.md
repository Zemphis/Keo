## Intuition

Cousins live on the same level. Among the `c` people on a level there are $\binom{c}{2}$ pairs; the ones that aren't
cousins are exactly the sibling pairs, and a sibling pair exists for every parent with two children. So process the tree
level by level and count.

## Algorithm

BFS by levels. For each level:

1. Add `c * (c - 1) / 2` for its `c` nodes.
2. While building the next level, count the parents on this level that have two children; each creates one sibling pair on
   the next level, so subtract that count (it will be included in the next level's $\binom{c}{2}$).

## Why it's correct

Every pair of same-level nodes is counted once by $\binom{c}{2}$. A pair is not a cousin pair exactly when the two share a
parent, and each parent with two children contributes exactly one such pair, subtracted once. The root's level has no
sibling pairs, and subtracting the sibling pairs of level `d + 1` while processing level `d` keeps the bookkeeping aligned.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$ for the levels.

## Common mistakes

Comparing every pair on each level, which is $O(n^2)$ for a wide tree. Forgetting the empty tree.

```python
def count_cousin_pairs(vals: list[int], left: list[int], right: list[int]) -> int:
    if not vals:
        return 0
    pairs = 0
    level = [0]
    while level:
        c = len(level)
        pairs += c * (c - 1) // 2  # all same-generation pairs
        nxt = []
        sibling_pairs = 0
        for u in level:
            if left[u] != -1:
                nxt.append(left[u])
            if right[u] != -1:
                nxt.append(right[u])
            if left[u] != -1 and right[u] != -1:  # these two share a parent
                sibling_pairs += 1
        pairs -= sibling_pairs  # remove pairs that are siblings on the next level
        level = nxt
    return pairs
```
