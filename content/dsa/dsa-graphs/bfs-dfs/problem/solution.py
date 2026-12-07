def count_plots(field: list[str]) -> int:
    rows, cols = len(field), len(field[0])
    seen = [[False] * cols for _ in range(rows)]
    plots = 0
    for r in range(rows):
        for c in range(cols):
            if seen[r][c]:
                continue
            plots += 1  # a new plot starts here; mark all of it
            seen[r][c] = True
            stack = [(r, c)]
            while stack:
                ur, uc = stack.pop()
                for nr, nc in ((ur - 1, uc), (ur + 1, uc), (ur, uc - 1), (ur, uc + 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and field[nr][nc] == field[ur][uc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
    return plots
