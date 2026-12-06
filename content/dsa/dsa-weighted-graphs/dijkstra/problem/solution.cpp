long long cheapestRoute(int n, const vector<vector<int>>& roads, int src, int dst) {
    vector<vector<pair<int, int>>> adj(n);  // adj[a] = {b, toll}
    for (const auto& r : roads) adj[r[0]].push_back({r[1], r[2]});

    const long long INF = LLONG_MAX;
    vector<long long> dist(n, INF);
    using Item = pair<long long, int>;  // {distance, town}
    priority_queue<Item, vector<Item>, greater<Item>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;  // stale entry
        if (u == dst) break;        // dst's distance is final once popped
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    return dist[dst] == INF ? -1 : dist[dst];
}
