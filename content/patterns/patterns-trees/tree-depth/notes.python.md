---
id: tree-depth
version: 1
---

# Bottom-up tree recursion

Many tree questions ask for something that depends on whole subtrees: a subtree's height, size, sum, minimum, or whether it
has some property. The pattern is always the same: recurse into both children, get their results back, combine them with
the current node, and return the combination. Because children finish before their parent, this is a **post-order**
traversal.

## The shape

```python
def solve(u: int):
    if u == -1:
        return ...                         # the summary of an empty tree
    L = solve(left[u])
    R = solve(right[u])
    return combine(vals[u], L, R)
```

Three decisions define every instance:

1. **What the summary is** (a number, a pair, a struct).
2. **The empty tree's summary**: 0 for sums and sizes, −1 or 0 for heights depending on whether you count edges or nodes,
   `true` for "is balanced".
3. **How to combine**: sum: `vals[u] + L + R`; size: `1 + L + R`; height: `1 + max(L, R)`.

## Answers that aren't the return value

Often the question asks for something **over all nodes**, like "the largest subtree sum anywhere" or "how many subtrees are
balanced". The recursion still returns the plain summary (the subtree's sum), and each call additionally updates a running
answer:

```python
def largest_subtree_sum(vals: list[int], left: list[int], right: list[int]) -> int:
    best = float("-inf")

    def subtree_sum(u: int) -> int:
        nonlocal best                      # assigning to an enclosing variable needs nonlocal
        if u == -1:
            return 0
        s = vals[u] + subtree_sum(left[u]) + subtree_sum(right[u])
        best = max(best, s)                # every subtree is considered once
        return s

    subtree_sum(0)
    return best
```

Initialise the running answer carefully: with negative values, starting `best` at 0 would wrongly report 0 when every
subtree sum is negative.

## Returning two things

When the combine step needs more than one fact, return a tuple. "Is this subtree balanced, and how tall is
it?" returns both; a common shortcut is to return the height or `-1` as a "not balanced" marker, which keeps the return value
a single `int`.

## Cost and depth

Each node is visited once: $O(n)$. Recursion depth equals the tree's height, which can reach $n$ for a chain. Python stops at a
depth of about 1,000 with `RecursionError`, so for trees that may be deeper, use an explicit stack: compute a post-order with a stack, then process nodes in
reverse order of discovery, so children are always handled before parents.

> [!question]- In a tree whose every value is negative, what is the largest subtree sum?
> The largest (least negative) **leaf** value. Every subtree contains a leaf, and adding more negative values only lowers a
> sum, so the best subtree is a single leaf. (An internal node's value doesn't count on its own: its subtree includes its
> children.)

## Key takeaways

- Bottom-up = post-order: recurse into children, combine their summaries with the node, return.
- Define the summary, the empty tree's value, and the combine step.
- For "best over all subtrees", return the plain summary and update a global answer at every node.
- Return a tuple (or a sentinel like −1) when the combine step needs several facts.
- $O(n)$ time, $O(h)$ stack; use an explicit stack for trees deeper than about 1,000.
