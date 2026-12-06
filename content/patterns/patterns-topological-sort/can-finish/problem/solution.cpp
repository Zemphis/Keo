bool canRunAll(int n, const vector<vector<int>>& rules) {
    vector<vector<int>> after(n);
    vector<int> indeg(n, 0);
    for (const auto& r : rules) {
        after[r[0]].push_back(r[1]);  // r[0] must run before r[1]
        indeg[r[1]]++;
    }
    queue<int> ready;
    for (int s = 0; s < n; s++)
        if (indeg[s] == 0) ready.push(s);
    int ran = 0;
    while (!ready.empty()) {
        int s = ready.front();
        ready.pop();
        ran++;
        for (int t : after[s])
            if (--indeg[t] == 0) ready.push(t);
    }
    return ran == n;  // steps on or behind a cycle never become ready
}
