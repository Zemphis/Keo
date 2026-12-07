def rotate_once(grid: list[list[int]]) -> list[list[int]]:
    # One 90-degree clockwise turn: an R x C image becomes C x R, and (r, c) moves to (c, R - 1 - r).
    rows, cols = len(grid), len(grid[0])
    out = [[0] * rows for _ in range(cols)]
    for r in range(rows):
        for c in range(cols):
            out[c][rows - 1 - r] = grid[r][c]
    return out


def rotate_turns(image: list[list[int]], k: int) -> list[list[int]]:
    result = [row[:] for row in image]
    for _ in range(k % 4):  # four turns change nothing
        result = rotate_once(result)
    return result
