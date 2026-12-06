vector<int> prefixCounts(const vector<string>& words, const vector<string>& queries) {
    // Trie with nodes in vectors; child -1 means absent. passing[u] = words whose path goes through u.
    vector<array<int, 26>> next;
    vector<int> passing;
    auto addNode = [&]() {
        array<int, 26> empty;
        empty.fill(-1);
        next.push_back(empty);
        passing.push_back(0);
        return (int)next.size() - 1;
    };
    addNode();  // root

    for (const string& w : words) {
        int u = 0;
        for (char ch : w) {
            int c = ch - 'a';
            if (next[u][c] == -1) {
                int v = addNode();  // assign after push_back may reallocate
                next[u][c] = v;
            }
            u = next[u][c];
            passing[u]++;
        }
    }

    vector<int> result;
    result.reserve(queries.size());
    for (const string& q : queries) {
        int u = 0;
        for (char ch : q) {
            u = next[u][ch - 'a'];
            if (u == -1) break;
        }
        result.push_back(u == -1 ? 0 : passing[u]);
    }
    return result;
}
