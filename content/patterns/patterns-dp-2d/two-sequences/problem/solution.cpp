int countMerges(const string& first, const string& second, const string& merged) {
    const long long MOD = 1000000007;
    int n = first.size(), m = second.size();
    if (n + m != (int)merged.size()) return 0;
    // ways[i][j]: ways to build merged[0..i+j) from first[0..i) and second[0..j)
    vector<vector<long long>> ways(n + 1, vector<long long>(m + 1, 0));
    ways[0][0] = 1;
    for (int i = 0; i <= n; i++)
        for (int j = 0; j <= m; j++) {
            if (i == 0 && j == 0) continue;
            char last = merged[i + j - 1];
            long long w = 0;
            if (i > 0 && first[i - 1] == last) w += ways[i - 1][j];   // last song from first
            if (j > 0 && second[j - 1] == last) w += ways[i][j - 1];  // last song from second
            ways[i][j] = w % MOD;
        }
    return (int)ways[n][m];
}
