vector<int> levelSpread(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    vector<int> result;
    if (vals.empty()) return result;
    queue<int> q;
    q.push(0);
    while (!q.empty()) {
        int width = q.size();  // nodes on this depth
        int lo = vals[q.front()], hi = lo;
        for (int i = 0; i < width; i++) {
            int u = q.front();
            q.pop();
            lo = min(lo, vals[u]);
            hi = max(hi, vals[u]);
            if (left[u] != -1) q.push(left[u]);
            if (right[u] != -1) q.push(right[u]);
        }
        result.push_back(hi - lo);  // at most 2e9, fits in int
    }
    return result;
}
