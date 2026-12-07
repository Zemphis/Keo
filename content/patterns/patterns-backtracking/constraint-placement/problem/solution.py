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
