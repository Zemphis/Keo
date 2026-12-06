## Intuition

Treat every square as a vertex, joined to each side-neighbour that grows the same crop. A plot is then a connected
component, and counting plots is counting components: scan the grid, and every square not yet visited starts a new plot
that a search marks entirely.

## Algorithm

1. Keep a `seen` grid.
2. For each square in row-major order: if unseen, increment the count and run DFS (explicit stack) or BFS from it,
   moving only to in-bounds, unseen neighbours with the **same letter**, marking each when pushed.
3. Return the count.

## Why it's correct

Each search marks exactly the squares reachable through same-crop side moves, which is the plot containing the start.
A square is skipped later only if an earlier search marked it, so every plot is counted once, at its first square in
scan order.

## Complexity

- Time: $O(R \cdot C)$: each square is pushed once and checks 4 neighbours.
- Space: $O(R \cdot C)$ for `seen` and the stack.

## Common mistakes

Recursive DFS on a $300 \times 300$ grid can recurse $9 \times 10^4$ deep (a winding snake-shaped plot), risking a stack
overflow; an explicit stack avoids it. Comparing a neighbour with the **start** square's letter instead of the current
one gives the same result here (all squares of a plot share a letter), but checking diagonals or forgetting the bounds
check does not.

```cpp
int countPlots(const vector<string>& field) {
    int rows = field.size(), cols = field[0].size();
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    int plots = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (seen[r][c]) continue;
            plots++;
            vector<pair<int, int>> st = {{r, c}};
            seen[r][c] = true;
            while (!st.empty()) {
                auto [ur, uc] = st.back();
                st.pop_back();
                for (int d = 0; d < 4; d++) {
                    int nr = ur + dr[d], nc = uc + dc[d];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                    if (seen[nr][nc] || field[nr][nc] != field[ur][uc]) continue;
                    seen[nr][nc] = true;
                    st.push_back({nr, nc});
                }
            }
        }
    return plots;
}
```
