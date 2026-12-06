## Intuition

Each station receives the alert at its earliest possible time, which is the shortest-path distance from the source when
delays are edge weights. All stations receive it in parallel, so the moment the last one is reached is the largest of their
distances.

## Algorithm

1. Build one-way adjacency lists.
2. Run Dijkstra from `source` with `long long` distances.
3. If any listed station is unreachable, return `-1`; otherwise return the maximum distance among them.

## Why it's correct

Relays forward immediately along every link, so the alert reaches each relay at the earliest time along any path, which is
the shortest-path distance (delays are non-negative, so Dijkstra applies). The last listed station to be reached determines
when all of them have the alert.

## Complexity

- Time: $O((n + m) \log n)$.
- Space: $O(n + m)$.

## Common mistakes

Adding links in both directions. Taking the maximum over all relays instead of just the listed stations. Using `int` for
distances: a chain of $10^5$ links with delays of $10^9$ reaches $10^{14}$.

```cpp
long long alertTime(int n, const vector<vector<int>>& links, int source, const vector<int>& stations) {
    vector<vector<pair<int, int>>> adj(n);
    for (const auto& l : links) adj[l[0]].push_back({l[1], l[2]});
    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    using Item = pair<long long, int>;
    priority_queue<Item, vector<Item>, greater<Item>> pq;
    dist[source] = 0;
    pq.push({0, source});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    long long last = 0;
    for (int s : stations) {
        if (dist[s] == INF) return -1;
        last = max(last, dist[s]);
    }
    return last;
}
```
