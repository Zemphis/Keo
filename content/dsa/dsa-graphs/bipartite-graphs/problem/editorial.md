## Intuition

Volunteers are vertices and conflicts are edges. An assignment to two shifts that splits every conflict is a
two-colouring, so the question is whether the conflict graph is **bipartite**.

## Algorithm

1. Build adjacency lists from `conflicts`.
2. For every volunteer without a shift, put them on shift 0 and BFS. Each unassigned neighbour gets the other shift.
3. If an edge connects two volunteers already on the same shift, return `false`. If every component finishes, return
   `true`.

## Why it's correct

Within a connected group, once one volunteer's shift is fixed, every neighbour's shift is forced, and so on outward;
BFS assigns exactly those forced shifts. If that ever puts two conflicting volunteers together, no assignment works
(choosing the other shift for the first volunteer only swaps everyone, which doesn't help). If BFS finishes without a
clash, the shifts it assigned split every conflict. Separate groups don't interact, so each is handled on its own.

## Complexity

- Time: $O(n + m)$ for $m$ conflicts.
- Space: $O(n + m)$.

## Common mistakes

Starting BFS only from volunteer 0, which misses an odd cycle in another group. Duplicate conflict pairs are harmless:
they just repeat an edge.

```cpp
bool canSplit(int n, const vector<vector<int>>& conflicts) {
    vector<vector<int>> adj(n);
    for (const auto& c : conflicts) {
        adj[c[0]].push_back(c[1]);
        adj[c[1]].push_back(c[0]);
    }
    vector<int> shift(n, -1);
    for (int s = 0; s < n; s++) {
        if (shift[s] != -1) continue;
        shift[s] = 0;
        queue<int> q;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v : adj[u]) {
                if (shift[v] == -1) {
                    shift[v] = 1 - shift[u];
                    q.push(v);
                } else if (shift[v] == shift[u]) {
                    return false;
                }
            }
        }
    }
    return true;
}
```
