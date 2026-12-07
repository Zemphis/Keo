## Intuition

`k` can be a billion, but four quarter turns bring the image back to where it started, so only `k % 4` turns (0 to 3)
matter. Each turn is a coordinate mapping; because the image need not be square, each turn builds a new grid with
the width and height swapped.

## Deriving the mapping

Take the 2 × 3 example `[[1, 2, 3], [4, 5, 6]]` and rotate it clockwise by hand: `[[4, 1], [5, 2], [6, 3]]`.

- `1` at `(0, 0)` moves to `(0, 1)`.
- `3` at `(0, 2)` moves to `(2, 1)`.
- `4` at `(1, 0)` moves to `(0, 0)`.

The old column becomes the new row, and the old row `r` becomes new column `R - 1 - r` (the bottom row ends up on
the left). So `out[c][R - 1 - r] = image[r][c]`, with `out` having `C` rows and `R` columns.

## Algorithm

1. Reduce `k` to `k % 4`.
2. Apply the single-turn mapping that many times, each time to the previous result.

## Complexity

- Time: $O(R \cdot C)$: at most three passes over the pixels.
- Space: $O(R \cdot C)$ for the new grid.

## Common mistake

Looping `k` times instead of `k % 4` times: with `k = 10^9` that is billions of full copies and times out. Another is
reusing the square-matrix trick (transpose then reverse rows) in place, which breaks when `R != C`.

```python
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
```
