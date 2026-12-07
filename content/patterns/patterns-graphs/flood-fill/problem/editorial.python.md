## Intuition

The spill covers exactly the open tiles reachable from the start through side-to-side moves: a flood fill. Explore from the
start and count the tiles visited.

## Algorithm

1. If the starting tile is a shelf, return 0.
2. Push the start onto a stack and mark it.
3. Pop tiles one by one, counting them; push each in-bounds, open, unvisited neighbour and mark it.
4. Return the count.

## Why it's correct

Every pushed tile is reachable from the start (it neighbours a reachable open tile), and every reachable tile is eventually
pushed, because some neighbour on a path to it is processed and checks it. Marking on push counts each tile once.

## Complexity

- Time: $O(R \cdot C)$.
- Space: $O(R \cdot C)$ for the visited grid and stack.

## Common mistakes

Forgetting to check that the start is open. Reading `floor[nr][nc]` before the bounds check. Recursive DFS on a 300 × 300
floor can recurse ~90,000 levels deep along a winding corridor; an explicit stack is safer.

```python
def spill_size(floor: list[str], row: int, col: int) -> int:
    if floor[row][col] == "#":
        return 0
    rows, cols = len(floor), len(floor[0])
    seen = [[False] * cols for _ in range(rows)]
    seen[row][col] = True
    stack = [(row, col)]
    covered = 0
    while stack:
        r, c = stack.pop()
        covered += 1
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            # On the floor, not visited, and not a shelf.
            if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and floor[nr][nc] != "#":
                seen[nr][nc] = True
                stack.append((nr, nc))
    return covered
```
