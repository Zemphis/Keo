## Intuition

A branch's profit is the department's own profit plus the profits of its two sub-branches. So compute branch totals bottom
up, children before parents, and keep the largest total seen.

## Algorithm

The natural code is a recursive function `total(u) = vals[u] + total(left[u]) + total(right[u])` that also updates a
global best. Because the tree can be a chain of $10^5$ nodes, the reference solution avoids deep recursion:

1. Collect nodes in pre-order with an explicit stack (parents before children).
2. Process them in **reverse** order: every child now comes before its parent, so its total is ready.
3. `total[u] = vals[u] + total[left] + total[right]`; update `best`.

## Why it's correct

Each branch total is computed exactly once from its children's totals, which are complete because children appear after
their parent in pre-order. Every department's branch is compared with `best`, so the maximum over all branches is found.
`best` starts empty (`None`) so that all-negative trees return the least negative branch rather than 0.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$.

## Common mistakes

Starting `best` at 0. A recursive solution is fine for
balanced trees but hits Python's recursion limit on a $10^5$-node chain; the tests include deep trees of moderate size.

```python
def richest_branch(vals: list[int], left: list[int], right: list[int]) -> int:
    # Iterative post-order (the tree can be a long chain, too deep to recurse): record a pre-order,
    # then process it in reverse, so every child is finished before its parent.
    order = []
    stack = [0]
    while stack:
        u = stack.pop()
        order.append(u)
        if left[u] != -1:
            stack.append(left[u])
        if right[u] != -1:
            stack.append(right[u])
    total = [0] * len(vals)
    best = None
    for u in reversed(order):
        total[u] = vals[u]
        if left[u] != -1:
            total[u] += total[left[u]]
        if right[u] != -1:
            total[u] += total[right[u]]
        if best is None or total[u] > best:  # every branch is considered once
            best = total[u]
    return best
```
