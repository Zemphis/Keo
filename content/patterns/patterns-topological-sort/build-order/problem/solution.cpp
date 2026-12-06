vector<int> assemblyOrder(int n, const vector<vector<int>>& rules) {
    vector<vector<int>> after(n);
    vector<int> indeg(n, 0);
    for (const auto& r : rules) {
        after[r[0]].push_back(r[1]);
        indeg[r[1]]++;
    }
    priority_queue<int, vector<int>, greater<int>> ready;  // smallest available part first
    for (int p = 0; p < n; p++)
        if (indeg[p] == 0) ready.push(p);
    vector<int> order;
    order.reserve(n);
    while (!ready.empty()) {
        int p = ready.top();
        ready.pop();
        order.push_back(p);
        for (int q : after[p])
            if (--indeg[q] == 0) ready.push(q);
    }
    if ((int)order.size() < n) return {};  // a cycle blocks some parts
    return order;
}
