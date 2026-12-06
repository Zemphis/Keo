int studyCircles(int n, const vector<vector<int>>& pairs) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];  // path halving
            x = parent[x];
        }
        return x;
    };
    int circles = n;
    for (const auto& p : pairs) {
        int a = find(p[0]), b = find(p[1]);
        if (a == b) continue;  // already in the same circle
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        circles--;  // two circles merged
    }
    return circles;
}
