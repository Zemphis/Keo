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

```cpp
int maxApples(const vector<vector<int>>& orchard) {
    int R = orchard.size(), C = orchard[0].size();
    const int NONE = -1;
    vector<vector<int>> best(R, vector<int>(C, NONE));
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (orchard[r][c] == -1) continue;
            if (r == 0 && c == 0) {
                best[r][c] = orchard[r][c];
                continue;
            }
            int from = NONE;
            if (r > 0) from = max(from, best[r - 1][c]);
            if (c > 0) from = max(from, best[r][c - 1]);
            if (from != NONE) best[r][c] = from + orchard[r][c];
        }
    return best[R - 1][C - 1];
}
```
