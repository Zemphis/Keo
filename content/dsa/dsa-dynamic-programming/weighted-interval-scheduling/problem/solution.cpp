long long maxEarnings(vector<vector<int>> requests) {
    sort(requests.begin(), requests.end(), [](const vector<int>& a, const vector<int>& b) { return a[1] < b[1]; });
    int n = requests.size();
    vector<int> ends(n);
    for (int i = 0; i < n; i++) ends[i] = requests[i][1];

    vector<long long> best(n + 1, 0);  // best[i] = max pay using the first i requests (by end time)
    for (int i = 1; i <= n; i++) {
        const auto& r = requests[i - 1];
        // Requests ending by r's start are compatible; they form the prefix of length p.
        int p = upper_bound(ends.begin(), ends.end(), r[0]) - ends.begin();
        best[i] = max(best[i - 1], best[p] + r[2]);
    }
    return best[n];
}
