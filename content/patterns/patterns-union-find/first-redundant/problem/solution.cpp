int cablesNeeded(int n, const vector<vector<int>>& cables) {
    if (n == 1) return 0;
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    int groups = n;
    for (int i = 0; i < (int)cables.size(); i++) {
        int a = find(cables[i][0]), b = find(cables[i][1]);
        if (a == b) continue;  // already connected: this cable adds nothing
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        if (--groups == 1) return i + 1;  // first moment everything is connected
    }
    return -1;
}
