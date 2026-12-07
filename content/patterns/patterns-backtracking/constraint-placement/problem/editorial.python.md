## Intuition

No two guards share a row, so every arrangement has at most one guard per row. Deciding rows in order (no guard, or a guard
in some column) generates each arrangement exactly once. Keeping the used columns and diagonals in boolean arrays makes every
check constant time, and the constraints prune the search hard.

## Algorithm

`place(row, placed)`:

1. If `placed == k`, count one arrangement (the remaining rows stay empty) and return.
2. If fewer rows remain than guards still needed, return.
3. Option A: leave `row` empty, `place(row + 1, placed)`.
4. Option B: for each open tile `(row, c)` whose column `c`, diagonal `row - c + n - 1` and anti-diagonal `row + c` are all
   free, mark them, recurse with `placed + 1`, then unmark.

## Why it's correct

Every valid arrangement assigns each row either no guard or one guard in a specific column; the search follows exactly that
sequence of decisions, so each arrangement is counted once and only valid placements are explored (the three arrays record
exactly the lines watched by placed guards). Arrangements are counted at the moment the k-th guard is placed, with the
remaining rows fixed as empty, so no arrangement is counted twice.

## Complexity

Exponential in the worst case, but tiny for $n \le 9$: the constraint arrays and the row-count pruning cut the search to at
most a few hundred thousand partial placements.

## Common mistakes

Forgetting the "leave this row empty" option when `k < n`, which misses every arrangement that skips a row. Treating
sculptures as blocking lines of sight; here they don't. Forgetting `k = 0`, which has exactly one arrangement (no guards).

```python
def guard_arrangements(floor: list[str], k: int) -> int:
    n = len(floor)
    col_used = [False] * n
    diag_used = [False] * (2 * n - 1)
    anti_used = [False] * (2 * n - 1)

    def place(row: int, placed: int) -> int:
        if placed == k:  # the remaining rows stay empty: one arrangement
            return 1
        if n - row < k - placed:  # not enough rows left (also covers row == n)
            return 0
        ways = place(row + 1, placed)  # leave this row without a guard
        for c in range(n):
            d, a = row - c + n - 1, row + c
            if floor[row][c] == "#" or col_used[c] or diag_used[d] or anti_used[a]:
                continue
            col_used[c] = diag_used[d] = anti_used[a] = True
            ways += place(row + 1, placed + 1)
            col_used[c] = diag_used[d] = anti_used[a] = False  # undo
        return ways

    return place(0, 0)
```
