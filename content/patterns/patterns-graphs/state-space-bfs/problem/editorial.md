## Intuition

Shortest path with equal-cost moves suggests BFS, but the tile alone doesn't capture the situation: arriving somewhere with
charges to spare opens routes that arriving with none doesn't. Make the BFS node the state **(row, col, charges left)**.

## Algorithm

1. Start from `(0, 0, charges)` with 0 moves; mark it visited.
2. Pop a state. If it is on the target tile, return its move count.
3. For each neighbour inside the grid: the new charge count is one less if the neighbour is rock. Skip it if that would be
   negative or the new state was already visited; otherwise mark and push it with one more move.
4. If the queue empties, return `-1`.

## Why it's correct

Every move costs exactly one, so BFS dequeues states in non-decreasing order of moves. Each state captures everything that
determines future moves (position and remaining charges), so exploring each state once loses no routes. The first dequeued
state on the target tile therefore has the minimum number of moves over all valid routes.

## Complexity

- Time: $O(R \cdot C \cdot (k + 1))$ states, each with 4 moves: at most $40 \cdot 40 \cdot 41 \cdot 4 \approx 2.6 \times 10^5$.
- Space: $O(R \cdot C \cdot (k + 1))$.

## Common mistakes

Marking tiles visited regardless of charges: an early arrival that spent its charges can block a slightly longer route that
still has charges for a later rock wall. Charging for leaving a rock tile instead of entering it. Returning when pushing the
target with a non-BFS search order (with BFS, returning on push or on pop both work, since all moves cost the same).

```cpp
int shortestDig(const vector<string>& mine, int charges) {
    int R = mine.size(), C = mine[0].size();
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<bool> seen((size_t)R * C * (charges + 1), false);
    auto id = [&](int r, int c, int j) { return ((size_t)r * C + c) * (charges + 1) + j; };
    queue<array<int, 4>> q;
    q.push({0, 0, charges, 0});
    seen[id(0, 0, charges)] = true;
    while (!q.empty()) {
        auto [r, c, j, d] = q.front();
        q.pop();
        if (r == R - 1 && c == C - 1) return d;
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            int nj = j - (mine[nr][nc] == '#' ? 1 : 0);
            if (nj < 0 || seen[id(nr, nc, nj)]) continue;
            seen[id(nr, nc, nj)] = true;
            q.push({nr, nc, nj, d + 1});
        }
    }
    return -1;
}
```
