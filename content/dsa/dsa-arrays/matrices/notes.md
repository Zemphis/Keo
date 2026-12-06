---
id: matrices
version: 1
---

# 2-D arrays and matrices

Grids are everywhere in interviews: game boards, images, maps, seat plans, spreadsheets. In C++ you will usually
hold them as `vector<vector<int>>` (or `vector<string>` for character grids). The ideas are simple, but index
mistakes are easy to make, so it pays to have a few patterns you can write without thinking.

## Rows, columns and bounds

```cpp
std::vector<std::vector<int>> grid(rows, std::vector<int>(cols, 0));
int rows = grid.size();
int cols = grid[0].size();      // only safe if rows > 0
int x = grid[r][c];             // row first, then column
```

Always index **row first**: `grid[r][c]`. A grid with `rows` rows and `cols` columns is "rows × cols"; it is square
only when the two are equal. Before touching a neighbour, check it is inside the grid:

```cpp
bool inside(int r, int c, int rows, int cols) {
    return r >= 0 && r < rows && c >= 0 && c < cols;
}
```

## Neighbours with direction arrays

Instead of four nearly identical `if` blocks, loop over direction offsets:

```cpp
const int dr[4] = {-1, 1, 0, 0};   // up, down, left, right
const int dc[4] = {0, 0, -1, 1};
for (int d = 0; d < 4; d++) {
    int nr = r + dr[d], nc = c + dc[d];
    if (inside(nr, nc, rows, cols)) { /* visit grid[nr][nc] */ }
}
```

Add the four diagonals (`{-1,-1}`, `{-1,1}`, `{1,-1}`, `{1,1}`) for 8-way movement.

## Traversal order

The natural order is **row-major**: finish row 0, then row 1, and so on. Inner loop over columns is also the
cache-friendly order, because each `vector<int>` row is contiguous in memory.

```cpp
for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++)
        visit(grid[r][c]);
```

## Transforming a matrix

Most grid transformations are a **mapping between coordinates**. Work out where cell `(r, c)` ends up, then copy.

- **Transpose** (swap rows and columns): `(r, c)` goes to `(c, r)`. The result is cols × rows.
- **Flip left–right** (mirror each row): `(r, c)` goes to `(r, cols - 1 - c)`.
- **Flip top–bottom**: `(r, c)` goes to `(rows - 1 - r, c)`.

For a **square** matrix you can rotate 90° clockwise **in place** by composing two of these: transpose, then mirror
each row.

```cpp
void rotateSquare(std::vector<std::vector<int>>& m) {
    int n = m.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            std::swap(m[i][j], m[j][i]);       // transpose
    for (auto& row : m)
        std::reverse(row.begin(), row.end());  // mirror each row
}
```

The transpose loop starts `j` at `i + 1`: swapping every pair twice would put everything back.

> [!warning] Non-square grids change shape
> Transposing or rotating a rows × cols grid produces a cols × rows grid, so it can't be done in place in the same
> `vector<vector<int>>`. Allocate the result with the new dimensions and fill it using the coordinate mapping.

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
- Use `dr`/`dc` arrays to loop over 4 or 8 neighbours.
- Row-major traversal (columns in the inner loop) is the natural, cache-friendly order.
- Transformations are coordinate mappings; a square rotation is a transpose plus a mirror, in place.
- Non-square transforms change the shape, so build a new grid.
