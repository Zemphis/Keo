int minSemesters(int n, const vector<vector<int>>& prereqs) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (const auto& p : prereqs) {
        adj[p[0]].push_back(p[1]);
        indeg[p[1]]++;
    }
    vector<int> current;
    for (int c = 0; c < n; c++)
        if (indeg[c] == 0) current.push_back(c);

    int semesters = 0, taken = 0;
    while (!current.empty()) {  // one iteration = one semester
        semesters++;
        taken += current.size();
        vector<int> next;
        for (int u : current)
            for (int v : adj[u])
                if (--indeg[v] == 0) next.push_back(v);  // all prerequisites now done
        current.swap(next);
    }
    return taken == n ? semesters : -1;
}
