int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];  // path halving
        x = parent[x];
    }
    return x;
}

vector<int> networksAfterEach(int n, const vector<vector<int>>& cables) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    int networks = n;
    vector<int> result;
    result.reserve(cables.size());
    for (const auto& c : cables) {
        int a = findRoot(parent, c[0]), b = findRoot(parent, c[1]);
        if (a != b) {  // two networks merge into one
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
            networks--;
        }
        result.push_back(networks);
    }
    return result;
}
