## Intuition

Any route to square `(r, c)` arrives from the square above or the square to the left. The best haul ending at `(r, c)` is
therefore the better of those two hauls plus the apples at `(r, c)`, provided at least one of them is reachable. That is a
grid DP filled row by row.

## The DP

- **State**: `best[r][c]` = most apples on a valid route ending at `(r, c)`, or `NONE` if no route reaches it.
- **Transition**: if `(r, c)` is a rock, `NONE`. Otherwise take the maximum of the reachable values among
  `best[r-1][c]` and `best[r][c-1]`; if neither is reachable, `NONE`; else add `orchard[r][c]`.
- **Base case**: `best[0][0] = orchard[0][0]` unless it is a rock.
- **Answer**: `best[R-1][C-1]`, which is `-1` (`NONE`) when unreachable.

Because apple counts are never negative, `-1` can double as the `NONE` marker and `max` naturally prefers any reachable
value over it.

## Why it's correct

Each route to `(r, c)` splits into a route to its predecessor plus the final step, so the best route to `(r, c)` extends
the best route to one of its two possible predecessors. Rows are filled top to bottom and columns left to right, so both
predecessors are final when `(r, c)` is computed.

## Complexity

- Time: $O(R \cdot C)$.
- Space: $O(R \cdot C)$; one row is enough if you only need the number.

## Common mistakes

Treating rocks as 0 apples, which lets routes pass through them. Adding apples to an unreachable predecessor (for
example `-1 + 5 = 4` looks like a real haul). Forgetting that the start itself may be a rock.

```python
def max_apples(orchard: list[list[int]]) -> int:
    rows, cols = len(orchard), len(orchard[0])
    NONE = -1  # unreachable (apple counts are never negative)
    best = [[NONE] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if orchard[r][c] == -1:  # rock
                continue
            if r == 0 and c == 0:
                best[r][c] = orchard[r][c]
                continue
            came_from = max(best[r - 1][c] if r > 0 else NONE, best[r][c - 1] if c > 0 else NONE)
            if came_from != NONE:
                best[r][c] = came_from + orchard[r][c]
    return best[rows - 1][cols - 1]
```
