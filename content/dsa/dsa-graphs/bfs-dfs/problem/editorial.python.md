## Intuition

Treat every square as a vertex, joined to each side-neighbour that grows the same crop. A plot is then a connected
component, and counting plots is counting components: scan the grid, and every square not yet visited starts a new plot
that a search marks entirely.

## Algorithm

1. Keep a `seen` grid.
2. For each square in row-major order: if unseen, increment the count and run DFS (explicit stack) or BFS from it,
   moving only to in-bounds, unseen neighbours with the **same letter**, marking each when pushed.
3. Return the count.

## Why it's correct

Each search marks exactly the squares reachable through same-crop side moves, which is the plot containing the start.
A square is skipped later only if an earlier search marked it, so every plot is counted once, at its first square in
scan order.

## Complexity

- Time: $O(R \cdot C)$: each square is pushed once and checks 4 neighbours.
- Space: $O(R \cdot C)$ for `seen` and the stack.

## Common mistakes

Recursive DFS on a $300 \times 300$ grid can recurse $9 \times 10^4$ deep (a winding snake-shaped plot), well past
Python's recursion limit; an explicit stack avoids it. Comparing a neighbour with the **start** square's letter instead of the current
one gives the same result here (all squares of a plot share a letter), but checking diagonals or forgetting the bounds
check does not.

```python
def count_plots(field: list[str]) -> int:
    rows, cols = len(field), len(field[0])
    seen = [[False] * cols for _ in range(rows)]
    plots = 0
    for r in range(rows):
        for c in range(cols):
            if seen[r][c]:
                continue
            plots += 1  # a new plot starts here; mark all of it
            seen[r][c] = True
            stack = [(r, c)]
            while stack:
                ur, uc = stack.pop()
                for nr, nc in ((ur - 1, uc), (ur + 1, uc), (ur, uc - 1), (ur, uc + 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and field[nr][nc] == field[ur][uc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
    return plots
```
