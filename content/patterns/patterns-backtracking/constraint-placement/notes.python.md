---
id: constraint-placement
version: 1
---

# Placing pieces under constraints

Placement puzzles ask how many ways (or whether there's a way) to put pieces on a board so that no rule is broken: guards
that can't see each other, queens that don't attack, tasks assigned so no worker is double-booked. The search has a clear
shape (one decision per row or slot), and its speed comes almost entirely from **O(1) constraint checks** and **early
pruning**.

## One decision per row

If no two pieces may share a row, process the board row by row: in each row, either place one piece (in some allowed column)
or, when fewer pieces than rows are needed, leave the row empty.

```python
def count_placements(board: list[str], k: int) -> int:
    n = len(board)
    col_used = [False] * n
    diag_used = [False] * (2 * n - 1)
    anti_used = [False] * (2 * n - 1)

    def place(row: int, placed: int) -> int:
        if placed == k:
            return 1                                   # remaining rows stay empty: one arrangement
        if row == n or n - row < k - placed:
            return 0                                   # not enough rows left: prune
        ways = place(row + 1, placed)                  # leave this row empty
        for c in range(n):
            d, a = row - c + n - 1, row + c            # diagonal ids
            if board[row][c] == '#' or col_used[c] or diag_used[d] or anti_used[a]:
                continue
            col_used[c] = diag_used[d] = anti_used[a] = True
            ways += place(row + 1, placed + 1)
            col_used[c] = diag_used[d] = anti_used[a] = False   # undo
        return ways

    return place(0, 0)
```

## Constraint sets instead of scans

Checking a new piece against every placed piece costs $O(k)$ per check. Instead, keep boolean arrays:

- `col_used[c]`: a piece already sits in column `c`;
- `diag_used[r - c + n - 1]`: cells on the same "\\" diagonal share `r - c`;
- `anti_used[r + c]`: cells on the same "/" diagonal share `r + c`.

The offset `n - 1` keeps `r - c` non-negative. Each check is now three lookups, and undoing is three assignments.

## Counting without double counting

Each arrangement must be counted once. Deciding rows in order, and declaring "placed == k" a complete arrangement (with the
rest of the rows empty), maps every set of k cells to exactly one path through the search. If instead you allowed pieces in
any order, the same set would be found $k!$ times.

## Pruning

- **Rows remaining**: if fewer rows remain than pieces still to place, stop.
- **Blocked cells**: skip them immediately.
- **Order**: for "is there any arrangement?" questions, try the most constrained row first and stop at the first success.

## Cost

Worst case is exponential, but constraints prune heavily: an open 8 × 8 board with 8 mutually non-attacking pieces (no
shared row, column or diagonal) has only 92 arrangements, and the row-by-row search reaches them while exploring a tiny
fraction of the $\binom{64}{8} \approx 4.4 \times 10^9$ possible sets of 8 cells.

> [!question]- Why is "r − c" the same for all cells on one "\\" diagonal?
> Moving one step down-right adds 1 to both r and c, leaving r − c unchanged.

## Key takeaways

- Make one decision per row (place in some column, or leave empty if k < n).
- Track columns and both diagonals in boolean arrays: `r - c + n - 1` and `r + c` identify the diagonals.
- Process rows in order so each arrangement is counted once.
- Prune when not enough rows remain; skip blocked cells; undo exactly what you set.
