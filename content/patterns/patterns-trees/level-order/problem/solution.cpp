long long countCousinPairs(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    if (vals.empty()) return 0;
    long long pairs = 0;
    vector<int> level = {0};
    while (!level.empty()) {
        long long c = level.size();
        pairs += c * (c - 1) / 2;  // all same-generation pairs
        vector<int> next;
        long long siblingPairs = 0;
        for (int u : level) {
            if (left[u] != -1) next.push_back(left[u]);
            if (right[u] != -1) next.push_back(right[u]);
            if (left[u] != -1 && right[u] != -1) siblingPairs++;  // these two share a parent
        }
        pairs -= siblingPairs;  // remove pairs that are siblings on the next level
        level.swap(next);
    }
    return pairs;
}
