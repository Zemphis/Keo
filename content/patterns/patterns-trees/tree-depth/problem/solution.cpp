long long richestBranch(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    int n = vals.size();
    // Iterative post-order (the tree can be a long chain): record a pre-order, then process it in reverse,
    // so every child is finished before its parent.
    vector<int> order;
    order.reserve(n);
    vector<int> st = {0};
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        order.push_back(u);
        if (left[u] != -1) st.push_back(left[u]);
        if (right[u] != -1) st.push_back(right[u]);
    }
    vector<long long> total(n, 0);
    long long best = LLONG_MIN;
    for (int k = n - 1; k >= 0; k--) {
        int u = order[k];
        total[u] = vals[u];
        if (left[u] != -1) total[u] += total[left[u]];
        if (right[u] != -1) total[u] += total[right[u]];
        best = max(best, total[u]);  // every branch is considered once
    }
    return best;
}
