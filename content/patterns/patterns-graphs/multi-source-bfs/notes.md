---
id: multi-source-bfs
version: 1
---

# Multi-source BFS

Plain BFS answers "how far is everything from **this** start?". Many problems instead ask "how far is each place from the
**nearest** of several starts?": the nearest exit, the nearest hospital, how long a fire takes to spread from several
points, when the last fresh fruit goes bad. Running one BFS per source works but multiplies the cost. Starting **all**
sources at once does it in a single pass.

## The idea

Put every source in the queue at distance 0 before the loop starts, then run an ordinary BFS:

```cpp
std::queue<std::pair<int, int>> q;
std::vector<std::vector<int>> dist(R, std::vector<int>(C, -1));
for (int r = 0; r < R; r++)
    for (int c = 0; c < C; c++)
        if (g[r][c] == 'S') { dist[r][c] = 0; q.push({r, c}); }
while (!q.empty()) {
    auto [r, c] = q.front(); q.pop();
    for (int k = 0; k < 4; k++) {
        int nr = r + dr[k], nc = c + dc[k];
        if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
        if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
        dist[nr][nc] = dist[r][c] + 1;
        q.push({nr, nc});
    }
}
```

**Why it works**: it's as if one invisible "super source" were connected to every real source by an edge of length 0. BFS
from the super source processes all distance-0 cells, then all distance-1 cells, and so on. A cell is first reached in the
layer equal to its distance to the **nearest** source, and that distance is final.

Cost: one BFS over the grid, $O(R \cdot C)$, regardless of the number of sources. Running a separate BFS per source would
cost $O(S \cdot R \cdot C)$.

## Reading the answer

- **Distance to nearest source** for each cell: `dist` itself.
- **Time until everything is reached** (spreading questions): the maximum `dist` over the cells that must be reached.
- **Unreachable cells**: still `-1` after the BFS. Decide what the problem wants (often return −1 if any required cell is
  unreachable).
- **Which source is nearest**: carry a source label along with each queued cell.

## Edge cases

- **No sources** at all: nothing is reachable; check this explicitly if cells need covering.
- **No cells to reach** (only sources and walls): the answer is usually 0.
- Distances in **layers**: if you need "minutes" for a spreading process, the layer number is the minute.

> [!question]- Two exits are at opposite ends of a 1 × 9 corridor. What is the farthest any cell is from its nearest exit?
> 4: the middle cell is four steps from either end.

## Key takeaways

- Seed the queue with every source at distance 0, then run one BFS.
- Each cell's first arrival gives its distance to the nearest source: a "super source" argument.
- $O(R \cdot C)$ total, independent of the number of sources.
- The maximum distance answers spreading-time questions; `-1` marks unreachable cells.
