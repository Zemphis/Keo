## Intuition

The spill covers exactly the open tiles reachable from the start through side-to-side moves: a flood fill. Explore from the
start and count the tiles visited.

## Algorithm

1. If the starting tile is a shelf, return 0.
2. Push the start onto a stack and mark it.
3. Pop tiles one by one, counting them; push each in-bounds, open, unvisited neighbour and mark it.
4. Return the count.

## Why it's correct

Every pushed tile is reachable from the start (it neighbours a reachable open tile), and every reachable tile is eventually
pushed, because some neighbour on a path to it is processed and checks it. Marking on push counts each tile once.

## Complexity

- Time: $O(R \cdot C)$.
- Space: $O(R \cdot C)$ for the visited grid and stack.

## Common mistakes

Forgetting to check that the start is open. Reading `floor[nr][nc]` before the bounds check. Recursive DFS on a 300 × 300
floor can recurse ~90,000 levels deep along a winding corridor; an explicit stack is safer.

```cpp
int spillSize(const vector<string>& floor, int row, int col) {
    if (floor[row][col] == '#') return 0;
    int R = floor.size(), C = floor[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<vector<bool>> seen(R, vector<bool>(C, false));
    vector<pair<int, int>> st = {{row, col}};
    seen[row][col] = true;
    int covered = 0;
    while (!st.empty()) {
        auto [r, c] = st.back();
        st.pop_back();
        covered++;
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            if (seen[nr][nc] || floor[nr][nc] == '#') continue;
            seen[nr][nc] = true;
            st.push_back({nr, nc});
        }
    }
    return covered;
}
```
