## Intuition

Volunteers are vertices and conflicts are edges. An assignment to two shifts that splits every conflict is a
two-colouring, so the question is whether the conflict graph is **bipartite**.

## Algorithm

1. Build adjacency lists from `conflicts`.
2. For every volunteer without a shift, put them on shift 0 and BFS. Each unassigned neighbour gets the other shift.
3. If an edge connects two volunteers already on the same shift, return `False`. If every component finishes, return
   `True`.

## Why it's correct

Within a connected group, once one volunteer's shift is fixed, every neighbour's shift is forced, and so on outward;
BFS assigns exactly those forced shifts. If that ever puts two conflicting volunteers together, no assignment works
(choosing the other shift for the first volunteer only swaps everyone, which doesn't help). If BFS finishes without a
clash, the shifts it assigned split every conflict. Separate groups don't interact, so each is handled on its own.

## Complexity

- Time: $O(n + m)$ for $m$ conflicts.
- Space: $O(n + m)$.

## Common mistakes

Starting BFS only from volunteer 0, which misses an odd cycle in another group. Duplicate conflict pairs are harmless:
they just repeat an edge.

```python
from collections import deque


def can_split(n: int, conflicts: list[list[int]]) -> bool:
    adj = [[] for _ in range(n)]
    for a, b in conflicts:
        adj[a].append(b)
        adj[b].append(a)
    shift = [-1] * n  # -1 = not assigned yet
    for s in range(n):
        if shift[s] != -1:  # each group of connected volunteers separately
            continue
        shift[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if shift[v] == -1:
                    shift[v] = 1 - shift[u]
                    queue.append(v)
                elif shift[v] == shift[u]:
                    return False  # a conflicting pair forced onto the same shift
    return True
```
