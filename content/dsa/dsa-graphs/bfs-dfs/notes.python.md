---
id: bfs-dfs
version: 1
---

# BFS and DFS

Breadth-first search and depth-first search are the two ways to visit everything reachable in a graph. Nearly every
graph question starts with one of them: is there a path, how many components, what is the fewest number of steps. The
code is short; the important parts are the visited set and choosing the right one.

## Breadth-first search

BFS explores in **layers**: the start, then everything one edge away, then two edges away. A queue produces that order.

```python
from collections import deque


def bfs(adj: list[list[int]], start: int) -> list[int]:
    dist = [-1] * len(adj)       # -1 = not visited yet
    dist[start] = 0
    q = deque([start])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:     # mark when pushing
                dist[v] = dist[u] + 1
                q.append(v)
    return dist                   # fewest edges from start, or -1 if unreachable
```

**Why BFS finds shortest paths** in an unweighted graph: nodes leave the queue in order of distance (all distance-d
nodes before any distance-(d+1) node), so the first time a node is discovered, it is through a shortest path.

## Depth-first search

DFS goes as deep as possible along one path before backing up. Recursion is the natural form:

```python
def dfs(adj: list[list[int]], u: int, seen: list[bool]) -> None:
    seen[u] = True
    for v in adj[u]:
        if not seen[v]:
            dfs(adj, v, seen)
```

The iterative version replaces the call stack with an explicit one. In Python this matters early: recursion stops at
1,000 frames by default (`RecursionError`), so a path of a few thousand vertices already breaks the recursive version
unless you raise the limit with `sys.setrecursionlimit`. Prefer the explicit stack for anything large:

```python
stack = [start]
seen[start] = True
while stack:
    u = stack.pop()
    for v in adj[u]:
        if not seen[v]:
            seen[v] = True
            stack.append(v)
```

DFS doesn't give shortest paths, but it is the base of cycle detection, topological sorting, and anything that needs
"finish a subtree, then do something" (post-order).

## Visited sets

Without a visited mark, any cycle makes the search loop forever, and even without cycles nodes get processed many
times. Mark a node **when you push it**, not when you pop it; otherwise the same node can be pushed by several
neighbours before it is processed.

## Connected components

Run a search from every vertex that hasn't been seen yet; each run discovers one component.

```python
components = 0
seen = [False] * n
for s in range(n):
    if not seen[s]:
        components += 1
        dfs(adj, s, seen)
```

## Grids

On a grid, a cell is a vertex and its four neighbours are generated with direction arrays; the visited set is a 2-D
array (or the grid itself, overwritten). Counting islands, flood fill and shortest paths in a maze are all this pattern.

## Cost

Each vertex is visited once and each edge examined once (twice for undirected graphs): $O(V + E)$ time, $O(V)$ extra
space. For an $R \times C$ grid that is $O(RC)$.

| Need                                                | Use                  |
| --------------------------------------------------- | -------------------- |
| Fewest edges / steps (unweighted)                   | BFS                  |
| Reachability, components                            | either               |
| Cycle detection, topological order, post-order work | DFS                  |
| Very deep graph                                     | BFS or iterative DFS |

> [!question]- Why does marking visited when popping cause extra work in BFS?
> A node can be discovered by several neighbours before it is popped, so it gets pushed several times. Marking on push
> guarantees each node enters the queue once.

## Key takeaways

- BFS uses a queue and explores by distance; in unweighted graphs it gives shortest paths.
- DFS goes deep first (recursion or an explicit stack); it powers cycle detection and topological sort.
- Always keep a visited set, and mark nodes when they are pushed.
- Components: start a search from every unvisited vertex and count the starts.
- Both are $O(V + E)$ time and $O(V)$ space; grids are graphs with neighbours generated on the fly.
