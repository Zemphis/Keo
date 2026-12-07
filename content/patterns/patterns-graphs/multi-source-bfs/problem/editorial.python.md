## Intuition

Each tile cares only about its **nearest** router. A BFS seeded with all routers at once expands in layers of increasing
distance from the set of routers, so the first time it reaches a tile is through the nearest router. One BFS gives every
tile's signal distance.

## Algorithm

1. Push every router with distance 0.
2. Run BFS through non-wall tiles, setting each newly reached tile's distance to its predecessor's plus one.
3. Scan all non-wall tiles: if any is unreached, return `-1`; otherwise return the largest distance.

## Why it's correct

Think of an extra node connected to every router by a zero-length edge. BFS from that node visits tiles in order of their
distance to the nearest router, and starting with all routers in the queue is exactly that BFS after its first step. So the
distance recorded for each tile is its signal distance. A tile never reached has no path to any router.

## Complexity

- Time: $O(R \cdot C)$, independent of the number of routers.
- Space: $O(R \cdot C)$.

## Common mistakes

Running a BFS from each router separately: with thousands of routers that's thousands of passes. Forgetting the case with
no routers (every open tile is then unreachable, so the answer is −1 if any open tile exists). Treating routers as walls or
skipping them in the final scan (a router's own tile has distance 0 and is fine).

```python
from collections import deque


def worst_signal_distance(office: list[str]) -> int:
    rows, cols = len(office), len(office[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if office[r][c] == "R":  # every router starts at distance 0
                dist[r][c] = 0
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < rows and 0 <= nc < cols and office[nr][nc] != "#" and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    worst = 0
    for r in range(rows):
        for c in range(cols):
            if office[r][c] == "#":
                continue
            if dist[r][c] == -1:  # no router reaches this tile
                return -1
            worst = max(worst, dist[r][c])
    return worst
```
