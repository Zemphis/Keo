int minDispatchCost(const vector<vector<int>>& cost) {
    int n = cost.size();
    const int INF = INT_MAX;
    // dp[mask]: cheapest way to give the first popcount(mask) couriers exactly the routes in mask
    vector<int> dp(1 << n, INF);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == INF) continue;
        int k = __builtin_popcount(mask);  // next courier to assign
        if (k == n) continue;
        for (int j = 0; j < n; j++)
            if (!(mask >> j & 1)) {
                int next = mask | (1 << j);
                dp[next] = min(dp[next], dp[mask] + cost[k][j]);
            }
    }
    return dp[(1 << n) - 1];
}
