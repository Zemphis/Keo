---
id: tree-pattern
version: 1
---

# Recognising tree techniques

Almost every binary tree problem is a traversal plus a decision about **which direction information flows**. Choose
correctly and the code is a few lines; choose wrongly and you end up passing awkward state around. This lesson is a
decision guide.

## Top-down: pass information to children

The parent knows something the children need: the depth so far, the path sum so far, the allowed range of values, the
maximum seen on the path from the root. Pass it as a parameter.

```python
# Count nodes whose value is at least every value on the path from the root.
def count_records(vals: list[int], left: list[int], right: list[int], u: int, max_so_far: int) -> int:
    if u == -1:
        return 0
    here = 1 if vals[u] >= max_so_far else 0
    m = max(max_so_far, vals[u])
    return (here + count_records(vals, left, right, left[u], m)
                 + count_records(vals, left, right, right[u], m))
```

## Bottom-up: children return summaries

The answer at a node depends on facts about its subtrees: height, size, sum, whether it's balanced, the best path going
down. Each call returns a summary, and the parent combines the two summaries (post-order).

```python
def subtree_sum(u: int) -> int:      # returns the sum of u's subtree
    if u == -1:
        return 0
    return vals[u] + subtree_sum(left[u]) + subtree_sum(right[u])
```

**Return one thing, record another.** Many problems need a global answer that differs from what the recursion returns. A
path that bends at a node can't be extended by its parent, so the function **returns** the best path going down (which the
parent can extend) and **updates a global best** with the bending path through this node. The diameter of a tree and the
maximum path sum both follow this shape.

## Level by level: BFS

Anything **per level** (sums per depth, the leftmost node of each level, the widest level, nodes at distance k from the
root) is natural with a queue, processing `len(q)` nodes per round. DFS with a `depth` parameter works too, writing into
`result[depth]`.

## BST order: in-order

For binary search trees, in-order traversal visits values in sorted order: k-th smallest, validating the BST property,
closest value to a target.

## Choosing quickly

| Question shape                                            | Technique                                              |
| --------------------------------------------------------- | ------------------------------------------------------ |
| needs context from ancestors (depth, path so far, bounds) | top-down parameters                                    |
| needs facts about subtrees (height, size, sums, balance)  | bottom-up return values                                |
| path that can bend anywhere                               | return "best downward", update a global "best through" |
| per-level answers                                         | BFS by levels (or DFS with depth)                      |
| sorted order in a BST                                     | in-order traversal                                     |

## Trees in Keo's problems

Problems pass a tree as three lists: `vals[i]`, and `left[i]`/`right[i]` holding child indices or `-1`. Node 0 is the
root; an empty tree has empty lists. Passing a list never copies it, and a nested helper function can read the outer
function's lists directly. Deep trees can exceed Python's recursion limit (about 1,000); see the next lessons.

> [!question]- "Return the number of nodes whose subtree sum is even." Top-down or bottom-up?
> Bottom-up: each node needs its children's subtree sums, which the recursion returns.

## Key takeaways

- Decide the direction of information first: top-down parameters or bottom-up return values.
- For bending paths, return the best downward path and update a global best through the node.
- Per-level questions are BFS by levels; BST order questions are in-order traversals.
- Trees arrive as `vals`/`left`/`right` index arrays with `-1` for no child and root 0.
