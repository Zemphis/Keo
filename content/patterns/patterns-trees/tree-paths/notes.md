---
id: tree-paths
version: 1
---

# Path problems in trees

A **path** in a tree is a sequence of connected nodes with no repeats. It goes up from one node to a turning point and
down to another, so it can **bend** at any node. Questions like "longest path", "path with the largest sum" or "longest path
whose values follow some rule" can't be answered by a plain top-down or bottom-up pass alone, because the best path may not
pass through the root. The standard technique: return one thing, record another.

## Two different quantities per node

At each node `u`, think about two kinds of path:

- **Downward path from `u`**: starts at `u` and goes down into **one** child's subtree. Its parent can extend it upward.
- **Path bending at `u`**: comes up from one child, through `u`, down into the other child. It can't be extended upward
  (a path can't fork).

So the recursion **returns** the best downward path (what the parent can use) and **updates a global answer** with the best
path bending at `u` (which combines the two best downward paths from the children, plus `u`).

```cpp
int best = 0;
int longestDown(int u) {                         // nodes on the longest downward path from u
    if (u == -1) return 0;
    int l = longestDown(left[u]), r = longestDown(right[u]);
    best = std::max(best, 1 + l + r);            // path bending at u
    return 1 + std::max(l, r);                   // path the parent can extend
}
```

This finds the longest path in the tree (its diameter, here counted in nodes) in $O(n)$.

## Adding conditions

When the path must satisfy a rule between **adjacent** nodes (values strictly increasing, alternating parity, equal
values), a child's downward path may only be used if the edge between `u` and that child satisfies the rule. Otherwise the
child contributes 0 to `u`, but the child's **own** paths have already been recorded when it was processed.

```cpp
int down(int u) {
    if (u == -1) return 0;
    int a = down(left[u]), b = down(right[u]);   // always recurse: children have their own best paths
    if (left[u] != -1 && !ok(u, left[u])) a = 0;  // edge breaks the rule: can't extend through it
    if (right[u] != -1 && !ok(u, right[u])) b = 0;
    best = std::max(best, 1 + a + b);
    return 1 + std::max(a, b);
}
```

Recurse into the children **even when** the edge to them fails the rule: a long valid path may live entirely inside that
subtree.

## Sums with negative values

For "maximum path sum" with negative values, a child's downward sum is only worth using if it is positive: use
`max(0, childDown)`. The answer is at least the best single node, so initialise the global to a very negative value, not 0.

## Deep trees

Recursion depth equals the tree's height. For trees that may be long chains (tens of thousands of nodes deep), compute
the same values with an iterative post-order: collect nodes in pre-order with a stack, then process them in reverse.

> [!question]- Why can't a path bending at u be returned to u's parent?
> Extending it upward would make u connect to three neighbours on the path (two children and the parent), which is a fork,
> not a path.

## Key takeaways

- A tree path goes up to a turning point and down again; it can bend anywhere.
- Return the best downward path (extendable); record the best bending path (`1 + a + b`) in a global.
- For adjacency rules, use a child's result only if the edge satisfies the rule, but always recurse into the child.
- For sums, drop negative branches with `max(0, ·)` and initialise the global very low.
- $O(n)$; use an iterative post-order for very deep trees.
