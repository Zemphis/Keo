vector<bool> canTravel(int n, vector<vector<int>> roads, const vector<vector<int>>& queries) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    auto unite = [&](int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    };

    sort(roads.begin(), roads.end(), [](const vector<int>& x, const vector<int>& y) { return x[2] < y[2]; });
    int q = queries.size();
    vector<int> order(q);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int x, int y) { return queries[x][2] < queries[y][2]; });

    vector<bool> answer(q);
    size_t next = 0;  // first road not yet added
    for (int qi : order) {
        int limit = queries[qi][2];
        while (next < roads.size() && roads[next][2] <= limit) {  // roads usable at this clearance
            unite(roads[next][0], roads[next][1]);
            next++;
        }
        answer[qi] = find(queries[qi][0]) == find(queries[qi][1]);
    }
    return answer;
}
