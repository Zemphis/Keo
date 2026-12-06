long long bestAdRevenue(const vector<int>& offers) {
    int n = offers.size();
    vector<long long> best(n + 1, 0);  // best[i] = top revenue using only the first i slots
    for (int i = 1; i <= n; i++) {
        long long air = offers[i - 1] + (i >= 3 ? best[i - 3] : 0);  // slots i-2 and i-1 stay empty
        best[i] = max(best[i - 1], air);
    }
    return best[n];
}
