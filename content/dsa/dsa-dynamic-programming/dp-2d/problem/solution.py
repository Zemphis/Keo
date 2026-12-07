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
