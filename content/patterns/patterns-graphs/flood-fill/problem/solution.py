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
