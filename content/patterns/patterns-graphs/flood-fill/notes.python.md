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

```python
DIRS = ((-1, 0), (1, 0), (0, -1), (0, 1))
```

## Iterative flood fill

```python
def fill(g: list[str], sr: int, sc: int) -> int:
    R, C = len(g), len(g[0])
    seen = [[False] * C for _ in range(R)]
    st = [(sr, sc)]
    seen[sr][sc] = True
    size = 0
    while st:
        r, c = st.pop()
        size += 1
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if not (0 <= nr < R and 0 <= nc < C):
                continue                                     # outside
            if seen[nr][nc] or g[nr][nc] == '#':
                continue                                     # visited or blocked
            seen[nr][nc] = True
            st.append((nr, nc))
    return size
```

Using a list as a stack (`append`/`pop`) gives DFS order; a `collections.deque` with `popleft` would give BFS order. For flood fill the order doesn't matter, only the set
of cells reached.

## Details

- **Check the start**: if the starting cell itself is blocked, the region is empty; return 0 before pushing anything.
- **Bounds before contents**: test `nr` and `nc` against the grid size before reading `g[nr][nc]`.
- **Mark on push**, so a cell reachable from several neighbours is counted once.
- **Recursion depth**: a recursive DFS can recurse once per cell; on a 300 × 300 grid with a snake-shaped region that is
  90,000 frames deep, far past Python's default limit of 1,000, so it raises `RecursionError`. An explicit stack avoids it.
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
- Generate neighbours from a `DIRS` tuple of `(dr, dc)` pairs; check bounds, then walls and visited.
- Return 0 immediately if the start is blocked; mark cells when pushing.
- Prefer an explicit stack or queue over recursion on large grids.
- $O(R \cdot C)$; repeat from every unvisited cell to count regions.
