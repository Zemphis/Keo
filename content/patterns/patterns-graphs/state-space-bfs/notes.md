---
id: state-space-bfs
version: 1
---

# BFS over states

Sometimes the position alone isn't enough to describe where you are in a search. If you may break through up to `k` walls,
standing on a cell with 2 breaks left is a different situation from standing there with 0 breaks left: different moves are
possible from it. BFS still finds the fewest moves, as long as each **node** of the search is the full **state**: the
position plus whatever extra information affects future moves.

## Defining the state

Ask: "what do I need to know, besides where I am, to decide what I can do next?"

| Problem                                  | State                                |
| ---------------------------------------- | ------------------------------------ |
| may break up to k walls                  | (row, col, breaks left)              |
| doors need keys picked up on the way     | (row, col, set of keys as a bitmask) |
| limited fuel, refuel at stations         | (cell, fuel left)                    |
| moving with momentum / direction matters | (row, col, direction)                |
| each move alternates between two modes   | (cell, mode)                         |

The number of states is (positions) × (values of the extra info). It must be small enough: a 40 × 40 grid with up to 10
breaks is 17,600 states; with a bitmask of 6 keys it is $1600 \times 64 \approx 10^5$.

## The search

The visited set is over **full states**, not cells:

```cpp
// seen[r][c][j]: reached (r, c) with j breaks left
std::vector<std::vector<std::vector<bool>>> seen(R, std::vector<std::vector<bool>>(C, std::vector<bool>(k + 1, false)));
std::queue<std::array<int, 4>> q;                 // r, c, breaks left, distance
q.push({0, 0, k, 0});
seen[0][0][k] = true;
while (!q.empty()) {
    auto [r, c, j, d] = q.front(); q.pop();
    if (r == R - 1 && c == C - 1) return d;       // the first arrival is the shortest
    for (int t = 0; t < 4; t++) {
        int nr = r + dr[t], nc = c + dc[t];
        if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
        int nj = j - (g[nr][nc] == '#' ? 1 : 0);  // stepping into a wall costs a break
        if (nj < 0 || seen[nr][nc][nj]) continue;
        seen[nr][nc][nj] = true;
        q.push({nr, nc, nj, d + 1});
    }
}
return -1;
```

Every move costs one step, so BFS still explores states in order of distance, and the first time the **target cell** is
popped (in any state) is the shortest route.

## Why a per-cell visited set is wrong

Marking only the cell means the first visit, perhaps having spent all breaks on a shortcut, blocks a later visit that arrives
one step later but with breaks to spare, which might be the only way to finish. States with different extra information are
genuinely different nodes.

## Pruning dominated states

Optional but useful: arriving at a cell with **more** breaks left is never worse than with fewer. You can keep, per cell, the
best number of breaks seen so far and skip arrivals that don't improve it. This shrinks the search but isn't needed for
correctness.

## Cost

$O(\text{states} \times \text{moves per state})$: here $O(R \cdot C \cdot (k + 1) \cdot 4)$ time and $O(R \cdot C \cdot (k+1))$
space.

> [!question]- In a 1 × 5 corridor ".#.#." with k = 1, can you get from one end to the other?
> No. Both walls are in the way and you may enter only one of them, so the answer is −1. With k = 2 it takes 4 moves.

## Key takeaways

- When extra information changes future moves, the BFS node is (position, extra info).
- Mark visited over full states; a per-cell visited set can wrongly block better arrivals.
- The first time the target is popped in any state gives the fewest moves.
- State count = positions × info values; keep it manageable. Bitmasks encode small sets (keys).
- Cost is $O(\text{states} \times \text{moves})$; dominated states can be pruned.
