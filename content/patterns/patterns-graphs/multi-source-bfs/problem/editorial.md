## Intuition

Each tile cares only about its **nearest** router. A BFS seeded with all routers at once expands in layers of increasing
distance from the set of routers, so the first time it reaches a tile is through the nearest router. One BFS gives every
tile's signal distance.

## Algorithm

1. Push every router with distance 0.
2. Run BFS through non-wall tiles, setting each newly reached tile's distance to its predecessor's plus one.
3. Scan all non-wall tiles: if any is unreached, return `-1`; otherwise return the largest distance.

## Why it's correct

Think of an extra node connected to every router by a zero-length edge. BFS from that node visits tiles in order of their
distance to the nearest router, and starting with all routers in the queue is exactly that BFS after its first step. So the
distance recorded for each tile is its signal distance. A tile never reached has no path to any router.

## Complexity

- Time: $O(R \cdot C)$, independent of the number of routers.
- Space: $O(R \cdot C)$.

## Common mistakes

Running a BFS from each router separately: with thousands of routers that's thousands of passes. Forgetting the case with
no routers (every open tile is then unreachable, so the answer is −1 if any open tile exists). Treating routers as walls or
skipping them in the final scan (a router's own tile has distance 0 and is fine).

```cpp
int worstSignalDistance(const vector<string>& office) {
    int R = office.size(), C = office[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<vector<int>> dist(R, vector<int>(C, -1));
    queue<pair<int, int>> q;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            if (office[r][c] == 'R') {
                dist[r][c] = 0;
                q.push({r, c});
            }
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            if (office[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    int worst = 0;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (office[r][c] == '#') continue;
            if (dist[r][c] == -1) return -1;
            worst = max(worst, dist[r][c]);
        }
    return worst;
}
```
