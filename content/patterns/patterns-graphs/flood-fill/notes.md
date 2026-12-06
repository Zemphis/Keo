---
id: flood-fill
version: 1
---

# Flood fill

Flood fill explores everything reachable from a starting cell through allowed moves: the paint-bucket tool, "how big is
this room?", "which cells does this spill reach?". It is a BFS or DFS on a grid, and it is the building block of island
counting, region labelling and many maze questions.

## The grid as a graph

Each cell is a node; it connects to its up, down, left and right neighbours (sometimes diagonals too) **if** the move is
allowed: inside the grid, not a wall, maybe "same colour as me". Neighbours are generated with direction arrays:

```cpp
const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
```

## Iterative flood fill

```cpp
int fill(const std::vector<std::string>& g, int sr, int sc) {
    int R = g.size(), C = g[0].size();
    std::vector<std::vector<bool>> seen(R, std::vector<bool>(C, false));
    std::vector<std::pair<int, int>> st = {{sr, sc}};
    seen[sr][sc] = true;
    int size = 0;
    while (!st.empty()) {
        auto [r, c] = st.back(); st.pop_back();
        size++;
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;   // outside
            if (seen[nr][nc] || g[nr][nc] == '#') continue;         // visited or blocked
            seen[nr][nc] = true;
            st.push_back({nr, nc});
        }
    }
    return size;
}
```

Using a vector as a stack gives DFS order; a queue would give BFS order. For flood fill the order doesn't matter, only the set
of cells reached.

## Details

- **Check the start**: if the starting cell itself is blocked, the region is empty; return 0 before pushing anything.
- **Bounds before contents**: test `nr` and `nc` against the grid size before reading `g[nr][nc]`.
- **Mark on push**, so a cell reachable from several neighbours is counted once.
- **Recursion depth**: a recursive DFS can recurse once per cell; on a 300 × 300 grid with a snake-shaped region that is
  90,000 frames deep. An explicit stack avoids stack overflow.
- **Modifying the input** (painting visited cells) avoids the `seen` grid, if the problem allows changing the input.

## Cost

Each cell is pushed at most once and checks 4 neighbours: $O(R \cdot C)$ time and space.

## Building on it

Run flood fill from every unvisited open cell and count how many times you start: that's the number of regions (islands).
Record the size of each run for "largest island". Record the cells for "label each region".

> [!question]- In the grid ["..#", "#..", "..."], how big is the region containing the top-left cell?
> 7: every '.' cell is connected (the top-left pair connects down through (1, 1)), and there are 7 of them.

## Key takeaways

- Flood fill = BFS/DFS on grid cells through allowed moves.
- Generate neighbours with `dr`/`dc`; check bounds, then walls and visited.
- Return 0 immediately if the start is blocked; mark cells when pushing.
- Prefer an explicit stack or queue over recursion on large grids.
- $O(R \cdot C)$; repeat from every unvisited cell to count regions.
