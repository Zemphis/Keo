long long countWindows(const vector<int>& deltas, int target, int minLen) {
    int n = deltas.size();
    vector<long long> prefix(n + 1, 0);
    for (int i = 0; i < n; i++) prefix[i + 1] = prefix[i] + deltas[i];

    // Counts of prefix[l] for every left end l that is at least minLen before the current end.
    unordered_map<long long, int> eligible;
    long long count = 0;
    for (int end = minLen; end <= n; end++) {
        eligible[prefix[end - minLen]]++;  // left end l = end - minLen just became allowed
        auto it = eligible.find(prefix[end] - target);
        if (it != eligible.end()) count += it->second;
    }
    return count;
}
