int longestZigzag(const vector<int>& vals, const vector<int>& left, const vector<int>& right) {
    int n = vals.size();
    auto parity = [&](int u) { return ((vals[u] % 2) + 2) % 2; };  // safe for negative values

    // Iterative post-order: pre-order with a stack, then process in reverse (children before parents).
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

    vector<int> down(n, 1);  // longest zigzag trail starting at u and going down
    int best = 1;
    for (int k = n - 1; k >= 0; k--) {
        int u = order[k];
        int a = 0, b = 0;  // usable trail lengths from the two children
        if (left[u] != -1 && parity(left[u]) != parity(u)) a = down[left[u]];
        if (right[u] != -1 && parity(right[u]) != parity(u)) b = down[right[u]];
        down[u] = 1 + max(a, b);
        best = max(best, 1 + a + b);  // trail bending at u
    }
    return best;
}
