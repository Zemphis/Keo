int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

long long cheapestNetwork(int n, vector<vector<int>> links) {
    sort(links.begin(), links.end(), [](const vector<int>& a, const vector<int>& b) { return a[2] < b[2]; });
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    long long total = 0;
    int used = 0;
    for (const auto& l : links) {
        int a = findRoot(parent, l[0]), b = findRoot(parent, l[1]);
        if (a == b) continue;  // already connected: this cable would close a cycle
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        total += l[2];
        if (++used == n - 1) break;  // spanning tree complete
    }
    return used == n - 1 ? total : -1;
}
