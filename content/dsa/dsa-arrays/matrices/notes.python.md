---
id: matrices
version: 1
---

# 2-D arrays and matrices

Grids are everywhere in interviews: game boards, images, maps, seat plans, spreadsheets. In Python you will usually
hold them as a list of lists (`list[list[int]]`), or a list of strings for character grids. The ideas are simple, but index
mistakes are easy to make, so it pays to have a few patterns you can write without thinking.

## Rows, columns and bounds

```python
grid = [[0] * cols for _ in range(rows)]   # NOT [[0] * cols] * rows: that repeats one row
rows = len(grid)
cols = len(grid[0])        # only safe if rows > 0
x = grid[r][c]             # row first, then column
```

Always index **row first**: `grid[r][c]`. Never build a grid with `[[0] * cols] * rows`: that makes `rows`
references to **one** row, so writing one cell changes a whole column. A grid with `rows` rows and `cols` columns is "rows × cols"; it is square
only when the two are equal. Before touching a neighbour, check it is inside the grid. Python raises `IndexError` past the end, but a negative
index like `grid[-1][c]` silently reads the last row, so the check matters:

```python
def inside(r: int, c: int, rows: int, cols: int) -> bool:
    return 0 <= r < rows and 0 <= c < cols
```

## Neighbours with direction arrays

Instead of four nearly identical `if` blocks, loop over direction offsets:

```python
for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):   # up, down, left, right
    nr, nc = r + dr, c + dc
    if inside(nr, nc, rows, cols):
        ...  # visit grid[nr][nc]
```

Add the four diagonals (`(-1, -1)`, `(-1, 1)`, `(1, -1)`, `(1, 1)`) for 8-way movement.

## Traversal order

The natural order is **row-major**: finish row 0, then row 1, and so on. Looping over the rows themselves
(`for row in grid:`) is the most Pythonic way to do it.

```python
for r in range(rows):
    for c in range(cols):
        visit(grid[r][c])
# or: for row in grid: for x in row: ...
```

## Transforming a matrix

Most grid transformations are a **mapping between coordinates**. Work out where cell `(r, c)` ends up, then copy.

- **Transpose** (swap rows and columns): `(r, c)` goes to `(c, r)`. The result is cols × rows.
- **Flip left–right** (mirror each row): `(r, c)` goes to `(r, cols - 1 - c)`.
- **Flip top–bottom**: `(r, c)` goes to `(rows - 1 - r, c)`.

For a **square** matrix you can rotate 90° clockwise **in place** by composing two of these: transpose, then mirror
each row.

```python
def rotate_square(m: list[list[int]]) -> None:
    n = len(m)
    for i in range(n):
        for j in range(i + 1, n):
            m[i][j], m[j][i] = m[j][i], m[i][j]   # transpose
    for row in m:
        row.reverse()                             # mirror each row
```

The transpose loop starts `j` at `i + 1`: swapping every pair twice would put everything back.

> [!warning] Non-square grids change shape
> Transposing or rotating a rows × cols grid produces a cols × rows grid, so it can't be done in place in the same
> list of lists. Allocate the result with the new dimensions and fill it using the coordinate mapping. (A handy
> one-liner for the transpose is `[list(col) for col in zip(*grid)]`.)

> [!tip] Derive the mapping on a tiny example
> Draw a 2 × 3 grid with labelled cells, perform the transformation by hand, and read off where `(0, 0)`, `(0, 2)`
> and `(1, 0)` went. Three points are usually enough to pin down the formula.

## Spiral order

To read a matrix in a spiral, keep four boundaries (`top`, `bottom`, `left`, `right`). Walk the top row left to
right and move `top` down; walk the right column and move `right` left; walk the bottom row backwards and move
`bottom` up; walk the left column upwards and move `left` right. Stop when the boundaries cross, and check them
between steps so a single remaining row or column isn't read twice.

> [!question]- Rotating a matrix 90° clockwise four times gives what?
> The original matrix. Rotations repeat every four turns, so k turns equal k mod 4 turns.

## Key takeaways

- Index `grid[r][c]`, row first; check bounds before reading neighbours.
- Loop over a tuple of `(dr, dc)` offsets for 4 or 8 neighbours.
- Row-major traversal (columns in the inner loop) is the natural order.
- Build grids with a comprehension, never `[[0] * cols] * rows`.
- Transformations are coordinate mappings; a square rotation is a transpose plus a mirror, in place.
- Non-square transforms change the shape, so build a new grid.
