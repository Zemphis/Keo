long long alertTime(int n, const vector<vector<int>>& links, int source, const vector<int>& stations) {
    vector<vector<pair<int, int>>> adj(n);  // one-way: a -> (b, delay)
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
        if (d > dist[u]) continue;  // stale entry
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
    }
    long long last = 0;
    for (int s : stations) {
        if (dist[s] == INF) return -1;  // never reached
        last = max(last, dist[s]);
    }
    return last;
}
