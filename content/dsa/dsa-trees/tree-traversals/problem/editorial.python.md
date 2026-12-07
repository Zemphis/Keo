## Intuition

The answer has one entry per depth, and breadth-first search visits the tree exactly one depth at a time. Process the
queue in rounds of `len(q)` nodes; each round is one depth, so track its minimum and maximum.

## Algorithm

1. If the tree is empty, return `[]`.
2. Push node 0. While the queue isn't empty:
   - let `width = len(q); initialise `lo`and`hi` to the front node's value;
   - pop `width` nodes, updating `lo` and `hi`, and push their children;
   - append `hi - lo`.

A DFS that passes the depth down and keeps `min_at[depth]` and `max_at[depth]` works equally well.

## Why it's correct

At the start of each round the queue holds exactly the nodes of one depth: initially just the root, and each round
replaces the nodes of depth `d` with their children, which are exactly the nodes of depth `d + 1`. So each round's
min and max are the min and max of that depth.

## Complexity

- Time: $O(n)$: each node is pushed and popped once.
- Space: $O(n)$ for the queue in the worst case (a wide level).

## Common mistakes

Forgetting the empty tree (reading `vals[0]` crashes). Mixing levels by not fixing `width` before the inner loop.
Initialising `lo` to 0 and `hi` to 0 instead of the first node's value, which is wrong when all scores at a depth are
positive or all negative.

```python
def level_spread(vals: list[int], left: list[int], right: list[int]) -> list[int]:
    result = []
    level = [0] if vals else []
    while level:
        depth_vals = [vals[u] for u in level]  # nodes on this depth
        result.append(max(depth_vals) - min(depth_vals))
        nxt = []
        for u in level:
            if left[u] != -1:
                nxt.append(left[u])
            if right[u] != -1:
                nxt.append(right[u])
        level = nxt
    return result
```
