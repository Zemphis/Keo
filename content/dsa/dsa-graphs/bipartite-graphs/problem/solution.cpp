bool canSplit(int n, const vector<vector<int>>& conflicts) {
    vector<vector<int>> adj(n);
    for (const auto& c : conflicts) {
        adj[c[0]].push_back(c[1]);
        adj[c[1]].push_back(c[0]);
    }
    vector<int> shift(n, -1);  // -1 = not assigned yet
    for (int s = 0; s < n; s++) {
        if (shift[s] != -1) continue;  // each group of connected volunteers separately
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
                    return false;  // a conflicting pair forced onto the same shift
                }
            }
        }
    }
    return true;
}
