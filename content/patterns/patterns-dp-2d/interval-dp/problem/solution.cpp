long long minMergeCost(const vector<int>& piles) {
    int n = piles.size();
    vector<long long> pre(n + 1, 0);  // pre[i] = total weight of piles[0..i)
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + piles[i];
    // cost[l][r]: cheapest way to merge piles l..r into a single pile
    vector<vector<long long>> cost(n, vector<long long>(n, 0));
    for (int len = 2; len <= n; len++)
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            long long best = LLONG_MAX;
            for (int k = l; k < r; k++)  // the last merge joins l..k with k+1..r
                best = min(best, cost[l][k] + cost[k + 1][r]);
            cost[l][r] = best + (pre[r + 1] - pre[l]);
        }
    return cost[0][n - 1];
}
