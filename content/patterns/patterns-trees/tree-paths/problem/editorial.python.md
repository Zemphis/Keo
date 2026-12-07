## Intuition

A trail in a tree climbs to a highest clearing and then descends, so it bends at exactly one node. For each node `u`,
compute `down[u]`, the longest zigzag trail that starts at `u` and only goes downward. The longest trail bending at `u` joins
`u` with the best downward trails of its children, but only through children whose parity differs from `u`'s.

## Algorithm

1. Process nodes children-first (iterative post-order, since the tree can be a chain).
2. For node `u`: a child contributes `down[child]` if its marker has the opposite parity, otherwise 0. Let the two
   contributions be `a` and `b`.
3. `down[u] = 1 + max(a, b)` and `best = max(best, 1 + a + b)`.

## Why it's correct

Any zigzag trail has a unique highest node `u` (closest to the entrance). It consists of `u` plus at most one downward
zigzag trail into each child's subtree, each starting at a child of opposite parity. The longest such downward trails have
lengths `down[child]`, so the longest trail with highest node `u` has `1 + a + b` nodes. Taking the maximum over all `u`
covers every trail. Children of equal parity contribute 0 to `u`, but their own trails were already counted when they were
processed.

## Complexity

- Time: $O(n)$.
- Space: $O(n)$.

## Common mistakes

Python's `%` makes parity safe: `-3 % 2` is `1` (in C++ it is `-1`, a classic bug). Skipping the recursion into a child whose parity matches (a long trail may live entirely
inside its subtree). Returning the bending trail to the parent, which would create a fork.

```python
def longest_zigzag(vals: list[int], left: list[int], right: list[int]) -> int:
    # Iterative post-order: pre-order with a stack, then process in reverse (children before parents).
    order = []
    stack = [0]
    while stack:
        u = stack.pop()
        order.append(u)
        if left[u] != -1:
            stack.append(left[u])
        if right[u] != -1:
            stack.append(right[u])
    down = [1] * len(vals)  # longest zigzag trail starting at u and going down
    best = 1
    for u in reversed(order):
        a = b = 0  # usable trail lengths from the two children (% 2 is never negative in Python)
        if left[u] != -1 and vals[left[u]] % 2 != vals[u] % 2:
            a = down[left[u]]
        if right[u] != -1 and vals[right[u]] % 2 != vals[u] % 2:
            b = down[right[u]]
        down[u] = 1 + max(a, b)
        best = max(best, 1 + a + b)  # trail bending at u
    return best
```
