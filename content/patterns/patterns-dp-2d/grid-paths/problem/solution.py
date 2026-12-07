def count_routes(warehouse: list[str]) -> int:
    MOD = 1_000_000_007
    rows, cols = len(warehouse), len(warehouse[0])
    ways = [[0] * cols for _ in range(rows)]  # routes from the start to each cell
    for r in range(rows):
        for c in range(cols):
            if warehouse[r][c] == "#":  # shelves have no routes
                continue
            if r == 0 and c == 0:
                ways[r][c] = 1
                continue
            w = 0
            if r > 0:
                w += ways[r - 1][c]  # from above
            if c > 0:
                w += ways[r][c - 1]  # from the left
            if r > 0 and c > 0:
                w += ways[r - 1][c - 1]  # diagonal
            ways[r][c] = w % MOD
    return ways[rows - 1][cols - 1]
