## Intuition

Shortest path with equal-cost moves suggests BFS, but the tile alone doesn't capture the situation: arriving somewhere with
charges to spare opens routes that arriving with none doesn't. Make the BFS node the state **(row, col, charges left)**.

## Algorithm

1. Start from `(0, 0, charges)` with 0 moves; mark it visited.
2. Pop a state. If it is on the target tile, return its move count.
3. For each neighbour inside the grid: the new charge count is one less if the neighbour is rock. Skip it if that would be
   negative or the new state was already visited; otherwise mark and push it with one more move.
4. If the queue empties, return `-1`.

## Why it's correct

Every move costs exactly one, so BFS dequeues states in non-decreasing order of moves. Each state captures everything that
determines future moves (position and remaining charges), so exploring each state once loses no routes. The first dequeued
state on the target tile therefore has the minimum number of moves over all valid routes.

## Complexity

- Time: $O(R \cdot C \cdot (k + 1))$ states, each with 4 moves: at most $40 \cdot 40 \cdot 41 \cdot 4 \approx 2.6 \times 10^5$.
- Space: $O(R \cdot C \cdot (k + 1))$.

## Common mistakes

Marking tiles visited regardless of charges: an early arrival that spent its charges can block a slightly longer route that
still has charges for a later rock wall. Charging for leaving a rock tile instead of entering it. Returning when pushing the
target with a non-BFS search order (with BFS, returning on push or on pop both work, since all moves cost the same).

```python
from collections import deque


def shortest_dig(mine: list[str], charges: int) -> int:
    rows, cols = len(mine), len(mine[0])
    # The state is (row, col, charges left): the same tile with more charges left is a different state.
    seen = {(0, 0, charges)}
    queue = deque([(0, 0, charges, 0)])  # r, c, charges left, moves so far
    while queue:
        r, c, j, d = queue.popleft()
        if r == rows - 1 and c == cols - 1:  # first arrival in BFS order is the shortest
            return d
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if not (0 <= nr < rows and 0 <= nc < cols):
                continue
            nj = j - (mine[nr][nc] == "#")  # drilling into rock costs a charge
            if nj >= 0 and (nr, nc, nj) not in seen:
                seen.add((nr, nc, nj))
                queue.append((nr, nc, nj, d + 1))
    return -1
```
