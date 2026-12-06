int countRoutes(const vector<string>& warehouse) {
    const long long MOD = 1000000007;
    int R = warehouse.size(), C = warehouse[0].size();
    vector<vector<long long>> ways(R, vector<long long>(C, 0));  // routes from the start to each cell
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (warehouse[r][c] == '#') continue;  // shelves have no routes
            if (r == 0 && c == 0) {
                ways[r][c] = 1;
                continue;
            }
            long long w = 0;
            if (r > 0) w += ways[r - 1][c];              // from above
            if (c > 0) w += ways[r][c - 1];              // from the left
            if (r > 0 && c > 0) w += ways[r - 1][c - 1];  // diagonal
            ways[r][c] = w % MOD;
        }
    return (int)ways[R - 1][C - 1];
}
