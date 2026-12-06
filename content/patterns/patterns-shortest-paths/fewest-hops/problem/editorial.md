## Intuition

Each friendship is one step and all steps are equal, so the shortest chain is the one with the fewest edges, which BFS finds.

## Algorithm

1. Build adjacency lists, adding each friendship in both directions.
2. BFS from `from`, recording each member's distance when first discovered.
3. Return `dist[to]` (still −1 if never discovered). Stopping early when `to` is dequeued is optional.

## Why it's correct

BFS dequeues members in non-decreasing order of distance, and a member is first discovered from a neighbour one step closer
to `from`. So the first recorded distance is the length of a shortest chain. Members not connected to `from` are never
discovered.

## Complexity

- Time: $O(n + m)$.
- Space: $O(n + m)$.

## Common mistakes

Adding friendships in one direction only. Using DFS, which finds **a** chain but not necessarily the shortest. Forgetting
that `from == to` is 0 (the BFS handles it, since `dist[from]` starts at 0).

```cpp
int introductions(int n, const vector<vector<int>>& friendships, int from, int to) {
    vector<vector<int>> adj(n);
    for (const auto& f : friendships) {
        adj[f[0]].push_back(f[1]);
        adj[f[1]].push_back(f[0]);
    }
    vector<int> dist(n, -1);
    queue<int> q;
    dist[from] = 0;
    q.push(from);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        if (u == to) break;
        for (int v : adj[u])
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q.push(v);
            }
    }
    return dist[to];
}
```
