long long launchTime(const vector<int>& durations, const vector<vector<int>>& deps) {
    int n = durations.size();
    vector<vector<int>> after(n);
    vector<int> indeg(n, 0);
    for (const auto& e : deps) {
        after[e[0]].push_back(e[1]);
        indeg[e[1]]++;
    }
    queue<int> ready;
    for (int t = 0; t < n; t++)
        if (indeg[t] == 0) ready.push(t);
    vector<long long> start(n, 0);  // earliest start, final once a task becomes ready
    long long lastFinish = 0;
    int processed = 0;
    while (!ready.empty()) {
        int u = ready.front();
        ready.pop();
        processed++;
        long long finish = start[u] + durations[u];
        lastFinish = max(lastFinish, finish);
        for (int v : after[u]) {
            start[v] = max(start[v], finish);  // v waits for its slowest prerequisite
            if (--indeg[v] == 0) ready.push(v);
        }
    }
    return processed == n ? lastFinish : -1;
}
