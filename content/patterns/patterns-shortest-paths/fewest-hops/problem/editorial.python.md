## Intuition

Each friendship is one step and all steps are equal, so the shortest chain is the one with the fewest edges, which BFS finds.

## Algorithm

1. Build adjacency lists, adding each friendship in both directions.
2. BFS from `from_`, recording each member's distance when first discovered.
3. Return `dist[to]` (still −1 if never discovered). Stopping early when `to` is dequeued is optional.

## Why it's correct

BFS dequeues members in non-decreasing order of distance, and a member is first discovered from a neighbour one step closer
to `from_`. So the first recorded distance is the length of a shortest chain. Members not connected to `from_` are never
discovered.

## Complexity

- Time: $O(n + m)$.
- Space: $O(n + m)$.

## Common mistakes

Adding friendships in one direction only. Using DFS, which finds **a** chain but not necessarily the shortest. Forgetting
that `from_ == to` is 0 (the BFS handles it, since `dist[from_]` starts at 0).

```python
from collections import deque


def introductions(n: int, friendships: list[list[int]], from_: int, to: int) -> int:
    adj = [[] for _ in range(n)]
    for a, b in friendships:
        adj[a].append(b)
        adj[b].append(a)  # friendship is mutual
    dist = [-1] * n
    dist[from_] = 0
    queue = deque([from_])
    while queue:
        u = queue.popleft()
        if u == to:  # BFS reaches it first through a shortest chain
            break
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist[to]
```
