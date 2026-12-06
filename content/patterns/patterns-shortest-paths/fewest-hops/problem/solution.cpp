int introductions(int n, const vector<vector<int>>& friendships, int from, int to) {
    vector<vector<int>> adj(n);
    for (const auto& f : friendships) {
        adj[f[0]].push_back(f[1]);
        adj[f[1]].push_back(f[0]);  // friendship is mutual
    }
    vector<int> dist(n, -1);
    queue<int> q;
    dist[from] = 0;
    q.push(from);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        if (u == to) break;  // BFS reaches it first through a shortest chain
        for (int v : adj[u])
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q.push(v);
            }
    }
    return dist[to];
}
